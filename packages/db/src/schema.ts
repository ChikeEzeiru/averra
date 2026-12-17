import { sql } from "drizzle-orm";
import { boolean, index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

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

/** A company. Every person belongs to exactly one workspace. */
export const workspaces = pgTable("workspaces", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    /** Short, unique handle (e.g. "lafarge"), typed with a username to sign in. */
    slug: text("slug").notNull().unique(),
    mode: workspaceMode("mode").notNull().default("sandbox"),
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

/** Short-lived codes: email verification, password reset. */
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
export type FileRecord = typeof files.$inferSelect;
