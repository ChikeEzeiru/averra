import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as accountSchema from "./schema";
import * as setupSchema from "./setup-schema";
import * as supportSchema from "./support-schema";

const schema = { ...accountSchema, ...setupSchema, ...supportSchema };

/** Create a Drizzle client over Neon's HTTP driver (works on Workers, no TCP pool needed). */
export function createDb(databaseUrl: string) {
  return drizzle(neon(databaseUrl), { schema });
}

export type Db = ReturnType<typeof createDb>;
export * from "./schema";
export * from "./setup-schema";
export * from "./support-schema";

// Query helpers, re-exported so apps use this package's copy of drizzle-orm (a second copy,
// pulled in by another dependency, has incompatible types).
export { and, asc, desc, eq, gt, inArray, isNull, like, lt, lte, notExists, or, sql } from "drizzle-orm";
