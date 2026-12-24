import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

/** Create a Drizzle client over Neon's HTTP driver (works on Workers, no TCP pool needed). */
export function createDb(databaseUrl: string) {
  return drizzle(neon(databaseUrl), { schema });
}

export type Db = ReturnType<typeof createDb>;
export * from "./schema";

// Query helpers, re-exported so apps use this package's copy of drizzle-orm (a second copy,
// pulled in by another dependency, has incompatible types).
export { and, asc, desc, eq, gt, inArray, isNull, like, lt, notExists, or, sql } from "drizzle-orm";
