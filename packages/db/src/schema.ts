import { sql } from "drizzle-orm";
import { boolean, index, integer, jsonb, pgEnum, pgTable, serial, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
    timestamp("updated_at", { withTimezone: true })
        .notNull()
        .defaultNow()
        .$onUpdate(() => new Date());

// ---------------------------------------------------------------------------
// Workspaces
// ---------------------------------------------------------------------------

/**
 * `sandbox`: the company is trying Averra with demo data and hasn't been approved yet.
 * `production`: approved by the Averra team; real data, stored in averra-prod.
 */
export const workspaceMode = pgEnum("workspace_mode", ["sandbox", "production"]);

/**
 * Colours for the workspace badge in the app header (the company's initials). Every one is checked
 * against the badge's text colour (#1c2322) for WCAG AA: all are 9:1 or better.
 * A workspace's colour is stored on it (see `badgeColour`), so every member always sees the same one;
 * editing this list only changes what new workspaces can get. The first 8 are the original set.
 */
export const BADGE_COLOURS = [
    "#a7c9ff",
    "#b8e3c6",
    "#ffd3a8",
    "#f5c2d4",
    "#d4c8f5",
    "#a8e0e6",
    "#f2e29b",
    "#c9d6cf",
    "#cde8a1",
    "#ffbfae",
    "#ead9b8",
    "#ecc0ec",
    "#9fd8c8",
    "#b8c2f2",
    "#cfdbe6",
    "#d6c6b4",
] as const;

/** A company. Every person belongs to exactly one workspace. */
export const workspaces = pgTable("workspaces", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    /** Short, unique handle (e.g. "lafarge"), typed with a username to sign in. */
    slug: text("slug").notNull().unique(),
    mode: workspaceMode("mode").notNull().default("sandbox"),
    /** Averra's own team. Its members are staff: they review access requests and never see a customer app. */
    internal: boolean("internal").notNull().default(false),
    /** The header badge's background, picked at random from BADGE_COLOURS when the workspace is created. */
    badgeColour: text("badge_colour")
        .notNull()
        .default(sql.raw(`(ARRAY[${BADGE_COLOURS.map((c) => `'${c}'`).join(", ")}]::text[])[floor(random() * ${BADGE_COLOURS.length})::int + 1]`)),
    /**
     * Whether the company sells through distributors. Off hides distributor pages and the Distributor role.
     * On doesn't mean every sale goes through one: a company can also sell straight to outlets.
     */
    distributorsEnabled: boolean("distributors_enabled").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
});

// ---------------------------------------------------------------------------
// Accounts (Better Auth tables: user, session, account, verification)
// ---------------------------------------------------------------------------

export const userRole = pgEnum("user_role", ["admin", "manager", "sales_rep", "distributor"]);

export const users = pgTable(
    "users",
    {
        id: text("id").primaryKey(),
        name: text("name").notNull(),
        /** Work email. Unique across Averra: one person, one workspace. */
        email: text("email").notNull().unique(),
        emailVerified: boolean("email_verified").notNull().default(false),
        /** Two-step sign-in is set up. Required for the Averra team. */
        twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
        image: text("image"),
        workspaceId: uuid("workspace_id")
            .notNull()
            .references(() => workspaces.id, { onDelete: "cascade" }),
        /** Full name without spaces, e.g. "AdaOkafor". Unique within the workspace, ignoring case. */
        username: text("username").notNull(),
        role: userRole("role").notNull(),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    (t) => [uniqueIndex("users_workspace_username_key").on(t.workspaceId, sql`lower(${t.username})`)],
);

export const sessions = pgTable(
    "sessions",
    {
        id: text("id").primaryKey(),
        token: text("token").notNull().unique(),
        userId: text("user_id")
            .notNull()
            .references(() => users.id, { onDelete: "cascade" }),
        expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
        ipAddress: text("ip_address"),
        userAgent: text("user_agent"),
        /** When this session passed two-step sign-in. Staff sessions without it count as signed out. */
        secondStepAt: timestamp("second_step_at", { withTimezone: true }),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    (t) => [index("sessions_user_id_idx").on(t.userId)],
);

/** Sign-in methods for a person. For email + password, `password` holds the hash. */
export const accounts = pgTable(
    "accounts",
    {
        id: text("id").primaryKey(),
        accountId: text("account_id").notNull(),
        providerId: text("provider_id").notNull(),
        userId: text("user_id")
            .notNull()
            .references(() => users.id, { onDelete: "cascade" }),
        accessToken: text("access_token"),
        refreshToken: text("refresh_token"),
        idToken: text("id_token"),
        accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
        refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
        scope: text("scope"),
        password: text("password"),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    (t) => [index("accounts_user_id_idx").on(t.userId)],
);

/** A person's authenticator app and backup codes (both encrypted by Better Auth), and wrong-code lockout. */
export const twoFactors = pgTable("two_factors", {
    id: text("id").primaryKey(),
    userId: text("user_id")
        .notNull()
        .unique()
        .references(() => users.id, { onDelete: "cascade" }),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    /** False until the first code from the app has been checked. */
    verified: boolean("verified").notNull().default(false),
    failedVerificationCount: integer("failed_verification_count").notNull().default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
});

/** Short-lived codes: email verification, password reset, the wait between password and second step. */
export const verifications = pgTable(
    "verifications",
    {
        id: text("id").primaryKey(),
        identifier: text("identifier").notNull(),
        value: text("value").notNull(),
        expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    (t) => [index("verifications_identifier_idx").on(t.identifier)],
);

// ---------------------------------------------------------------------------
// Invitations: the only way anyone but a workspace's first admin gets an account
// ---------------------------------------------------------------------------

export const invitations = pgTable(
    "invitations",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        workspaceId: uuid("workspace_id")
            .notNull()
            .references(() => workspaces.id, { onDelete: "cascade" }),
        email: text("email").notNull(),
        name: text("name").notNull(),
        role: userRole("role").notNull(),
        invitedById: text("invited_by_id").references(() => users.id, { onDelete: "set null" }),
        /** SHA-256 of the token in the invite link; the token itself is only ever in the email. */
        tokenHash: text("token_hash").notNull().unique(),
        expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
        acceptedAt: timestamp("accepted_at", { withTimezone: true }),
        revokedAt: timestamp("revoked_at", { withTimezone: true }),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    (t) => [
        index("invitations_workspace_id_idx").on(t.workspaceId),
        // One open invite per address at a time
        uniqueIndex("invitations_open_email_key")
            .on(sql`lower(${t.email})`)
            .where(sql`${t.acceptedAt} is null and ${t.revokedAt} is null`),
    ],
);

// ---------------------------------------------------------------------------
// Access requests: a sandbox workspace asks the Averra team for full access
// ---------------------------------------------------------------------------

/**
 * `submitted`: waiting for the Averra team (also after the customer answers a request for more info).
 * `needs_info`: the team asked for more details; the customer can update and resubmit.
 * `approved`: the workspace is live. `rejected`: final; the customer contacts support.
 */
export const accessStatus = pgEnum("access_status", ["submitted", "needs_info", "approved", "rejected"]);

/** One per workspace, updated in place when the customer resubmits. */
export const accessRequests = pgTable(
    "access_requests",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        /** Shown to staff and customers as VR-000124. */
        number: serial("number").notNull().unique(),
        workspaceId: uuid("workspace_id")
            .notNull()
            .unique()
            .references(() => workspaces.id, { onDelete: "cascade" }),
        status: accessStatus("status").notNull().default("submitted"),
        registeredName: text("registered_name").notNull(),
        country: text("country").notNull().default("Nigeria"),
        /** CAC registration number, e.g. RC123456 (or BN… for a business name). */
        rcNumber: text("rc_number").notNull(),
        website: text("website"),
        industry: text("industry").notNull(),
        /** The submitting admin's position in the company, e.g. "Head of Commercial". */
        jobTitle: text("job_title").notNull(),
        /** The customer's reply when they resubmit after the team asked for more information. */
        customerNote: text("customer_note"),
        submittedById: text("submitted_by_id").references(() => users.id, { onDelete: "set null" }),
        submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
        /** Checklist items the reviewer has ticked (keys from REVIEW_CHECKLIST). Staff only. */
        checklist: jsonb("checklist").$type<string[]>().notNull().default([]),
        /** Staff only, never shown to the customer. */
        reviewerNotes: text("reviewer_notes").notNull().default(""),
        /** What the customer is told: the details needed, or why the request was rejected. */
        decisionMessage: text("decision_message"),
        reviewedById: text("reviewed_by_id").references(() => users.id, { onDelete: "set null" }),
        reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    (t) => [index("access_requests_status_idx").on(t.status)],
);

export const accessEventKind = pgEnum("access_event_kind", ["submitted", "resubmitted", "info_requested", "approved", "rejected"]);

/** What happened to a request, who did it and when: the staff activity log. */
export const accessEvents = pgTable(
    "access_events",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        requestId: uuid("request_id")
            .notNull()
            .references(() => accessRequests.id, { onDelete: "cascade" }),
        kind: accessEventKind("kind").notNull(),
        actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
        /** The message sent to the customer with a decision, if any. */
        message: text("message"),
        createdAt: createdAt(),
    },
    (t) => [index("access_events_request_id_idx").on(t.requestId), index("access_events_created_at_idx").on(t.createdAt)],
);

// ---------------------------------------------------------------------------
// Files: metadata for objects stored in Cloudflare R2 (the bytes live in R2, not Postgres)
// ---------------------------------------------------------------------------

export const files = pgTable("files", {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull().unique(),
    contentType: text("content_type"),
    size: integer("size").notNull(),
    ownerId: text("owner_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
});

export type Workspace = typeof workspaces.$inferSelect;
export type User = typeof users.$inferSelect;
export type UserRole = (typeof userRole.enumValues)[number];
export type Invitation = typeof invitations.$inferSelect;
export type AccessRequest = typeof accessRequests.$inferSelect;
export type AccessStatus = (typeof accessStatus.enumValues)[number];
export type AccessEventKind = (typeof accessEventKind.enumValues)[number];
export type FileRecord = typeof files.$inferSelect;
