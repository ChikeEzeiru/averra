import { pgTable, text, timestamp, uuid, integer } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Metadata for objects stored in Cloudflare R2 (the bytes live in R2, not Postgres)
export const files = pgTable("files", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").notNull().unique(),
  contentType: text("content_type"),
  size: integer("size").notNull(),
  ownerId: uuid("owner_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type FileRecord = typeof files.$inferSelect;
