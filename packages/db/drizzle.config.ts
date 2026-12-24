import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

/**
 * Which Neon database drizzle-kit talks to. Two databases, kept in separate Neon projects:
 *
 *   sandbox     (default)  Neon project "averra-sandbox", database "neondb".
 *                          Dummy data for local development, sales demos and QA by users the
 *                          Averra team hasn't approved yet. Credentials: packages/db/.env
 *
 *   production             Neon project "averra-production", database "averra-prod".
 *                          REAL customer data only. Credentials: packages/db/.env.production
 *                          Only reached through the explicit `*:production` scripts.
 *
 * Both env files are git-ignored; see packages/db/.env.example.
 */
const target = process.env.DB_TARGET === "production" ? "production" : "sandbox";
const envFile = target === "production" ? ".env.production" : ".env";

config({ path: envFile, override: true, quiet: true });

if (!process.env.DATABASE_URL) {
  throw new Error(`DATABASE_URL is not set for the ${target} database. Add it to packages/db/${envFile} (see .env.example).`);
}

console.log(`drizzle-kit → ${target === "production" ? "PRODUCTION (averra-prod, real data)" : "sandbox (dummy data)"}`);

export default defineConfig({
  schema: ["./src/schema.ts", "./src/setup-schema.ts", "./src/support-schema.ts"],
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL },
});
