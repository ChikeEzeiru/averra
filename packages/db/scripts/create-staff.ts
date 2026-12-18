/**
 * Create an Averra staff account: someone on the Averra team who reviews requests for full access at /staff.
 *
 *   cd packages/db
 *   node --env-file=.env scripts/create-staff.ts "Chike Ezeiru" chike@yourdomain.com             # sandbox
 *   node --env-file=.env.production scripts/create-staff.ts "Chike Ezeiru" chike@yourdomain.com  # production
 *
 * Staff belong to the internal "Averra" workspace (handle "averra"), never to a customer's. The
 * password comes from STAFF_PASSWORD if set, otherwise a strong one is generated and printed once.
 * Staff sign in on the normal login page and land on /staff.
 */
import { neon } from "@neondatabase/serverless";
import { hashPassword } from "../../../apps/api/src/auth/password.ts";

const [name, rawEmail] = process.argv.slice(2);
if (!name || !rawEmail) {
    console.error('Usage: node --env-file=.env scripts/create-staff.ts "Full Name" email@example.com');
    process.exit(1);
}
if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set. Pass --env-file=.env (sandbox) or --env-file=.env.production.");
    process.exit(1);
}

const email = rawEmail.trim().toLowerCase();
const sql = neon(process.env.DATABASE_URL);

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const randomId = (length: number) => Array.from(crypto.getRandomValues(new Uint8Array(length)), (b) => alphabet[b % alphabet.length]).join("");

const [existing] = await sql`select id from users where email = ${email}`;
if (existing) {
    console.error(`${email} already has an Averra account.`);
    process.exit(1);
}

let [team] = await sql`select id from workspaces where internal = true limit 1`;
if (!team) {
    [team] = await sql`insert into workspaces (name, slug, mode, internal) values ('Averra', 'averra', 'production', true) returning id`;
    console.log("Created the internal Averra workspace (handle: averra).");
}

const password = process.env.STAFF_PASSWORD || `${randomId(6)}-${randomId(6)}-${randomId(6)}`;
const userId = randomId(32);
const username = name.normalize("NFC").replace(/[^\p{L}\p{N}._-]/gu, "").slice(0, 32) || "staff";

await sql`insert into users (id, name, email, email_verified, workspace_id, username, role)
          values (${userId}, ${name.trim()}, ${email}, true, ${team!.id}, ${username}, 'admin')`;
await sql`insert into accounts (id, account_id, provider_id, user_id, password)
          values (${randomId(32)}, ${userId}, 'credential', ${userId}, ${await hashPassword(password)})`;

console.log(`\nStaff account created for ${name} <${email}>.`);
if (!process.env.STAFF_PASSWORD) console.log(`Password (shown once, change it after signing in): ${password}`);
