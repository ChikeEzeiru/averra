import { sql } from "drizzle-orm";
import { boolean, check, index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { users, workspaces } from "./schema";

/*
 * Letting the Averra team help a company with its setup, and the record of what was done.
 */

/**
 * A company's permission for Averra staff to work on its setup pages. A company admin turns it on; it stops
 * working at `expiresAt` or as soon as `endedAt` is set. Old grants are kept as history.
 */
export const setupAccessGrants = pgTable(
    "setup_access_grants",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        workspaceId: uuid("workspace_id")
            .notNull()
            .references(() => workspaces.id, { onDelete: "cascade" }),
        /** What the company wants help with. */
        note: text("note"),
        grantedById: text("granted_by_id").references(() => users.id, { onDelete: "set null" }),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
        expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
        endedAt: timestamp("ended_at", { withTimezone: true }),
        /** Who ended it early. Null if it ran out. */
        endedById: text("ended_by_id").references(() => users.id, { onDelete: "set null" }),
    },
    (t) => [
        // One open grant per company. One that ran out is closed when the next is made.
        uniqueIndex("setup_access_grants_open_key")
            .on(t.workspaceId)
            .where(sql`${t.endedAt} is null`),
        index("setup_access_grants_workspace_idx").on(t.workspaceId, t.createdAt),
        check("setup_access_grants_expiry_check", sql`${t.expiresAt} > ${t.createdAt}`),
    ],
);

/** What an activity entry records. Stored as text, so adding one needs no migration. */
export type ActivityAction = "setup_access_started" | "setup_access_ended" | "setup_opened" | "two_step_reset";

/** Who did what in a company's workspace, and when. Entries are only ever added. */
export const workspaceActivity = pgTable(
    "workspace_activity",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        workspaceId: uuid("workspace_id")
            .notNull()
            .references(() => workspaces.id, { onDelete: "cascade" }),
        actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
        /** Kept here too, so the entry still names them if their account is removed. */
        actorName: text("actor_name").notNull(),
        /** True when the person was Averra staff helping, not one of the company's own people. */
        byAverra: boolean("by_averra").notNull().default(false),
        /** The permission staff were using. */
        grantId: uuid("grant_id").references(() => setupAccessGrants.id, { onDelete: "set null" }),
        action: text("action").$type<ActivityAction>().notNull(),
        /** Anything worth adding, e.g. a file name. */
        detail: text("detail"),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (t) => [index("workspace_activity_workspace_idx").on(t.workspaceId, t.createdAt)],
);

export type SetupAccessGrant = typeof setupAccessGrants.$inferSelect;
