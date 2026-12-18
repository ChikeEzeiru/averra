/**
 * Worst-case access requests for testing the approval screens (/staff and Settings › Full access)
 * with realistic hard data: long Nigerian company and personal names, stacked Yoruba diacritics,
 * long emails and URLs, the longest values the API accepts, many review rounds, a busy day.
 * SANDBOX ONLY. Every seeded workspace's handle starts with "worst-case-", so removal is exact.
 *
 *   cd packages/db
 *   node --env-file=.env scripts/worst-case-requests.ts add          # the worst-case companies
 *   node --env-file=.env scripts/worst-case-requests.ts add --huge   # plus 230 more (past the 200-row cap)
 *   node --env-file=.env scripts/worst-case-requests.ts remove       # back to normal demo data
 *
 * Seeded admins sign in with the password "sandbox-worst-1".
 */
import { neon } from "@neondatabase/serverless";
import { hashPassword } from "../../../apps/api/src/auth/password.ts";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Pass --env-file=.env (the sandbox).");
if (url.includes("averra-prod")) throw new Error("Refusing to seed test data into the production database.");

const sql = neon(url);
const [command = "add", flag] = process.argv.slice(2);
const DAY = 24 * 60 * 60 * 1000;
const ago = (days: number, hours = 0) => new Date(Date.now() - days * DAY - hours * 60 * 60 * 1000);
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => alphabet[b % alphabet.length]).join("");

if (command === "remove") {
    const removed = await sql`delete from workspaces where slug like 'worst-case-%' returning id`;
    console.log(`Removed ${removed.length} worst-case workspaces (their people, requests and history go with them).`);
    process.exit(0);
}

const [staff] = await sql`select u.id from users u join workspaces w on w.id = u.workspace_id where w.internal limit 1`;
if (!staff) throw new Error("Create a staff account first (scripts/create-staff.ts): the history needs a reviewer.");
const password = await hashPassword("sandbox-worst-1");

type Seed = {
    slug: string;
    workspace: string;
    admin: { name: string; email: string; username: string };
    request: { registeredName: string; rcNumber: string; website: string | null; industry: string; jobTitle: string; customerNote?: string };
    status: "submitted" | "needs_info" | "approved" | "rejected";
    decisionMessage?: string;
    /** Review rounds before the current state: each adds "asked for info" then "sent more details". */
    rounds?: number;
    daysAgo: number;
};

const LONG_MESSAGE = [
    "Thanks for your patience. We checked RC 1849302 on the CAC public search and the registered name there is \"Ọ̀ṣun Ẹ̀wà Agro-Allied Processing and Packaging Company Limited\", which doesn't match the name on this request.",
    "Could you send:\n1. The name exactly as it appears on your CAC certificate (Form CAC 2 / CAC 7)\n2. A link to your company's website or official social media page, since https://www.osunewaagroalliedprocessingandpackaging.com.ng/about-us/our-leadership-team/ doesn't load for us\n3. Confirmation that you're authorised to act for the company (a letter on company letterhead is enough)",
    "Once we have these we'll pick your request up again straight away.",
].join("\n\n");

const seeds: Seed[] = [
    {
        // Longest realistic everything, waiting for review, replied after two rounds
        slug: "worst-case-long",
        workspace: "Africa Prudential Agricultural Products and Allied Industries Manufacturing Company Limited",
        admin: {
            name: "Oluwaseyifunmi Adebayo-Ogunleye-Fashola",
            email: "oluwaseyifunmi.adebayo-ogunleye@africaprudentialagromanufacturing.com.ng",
            username: "OluwaseyifunmiAdebayo-Ogunleye",
        },
        request: {
            registeredName: "Africa Prudential Agricultural Products and Allied Industries Manufacturing Company Limited (formerly Prudential Agro-Allied Ventures Nigeria Limited)",
            rcNumber: "RC1849302",
            website: "africaprudentialagromanufacturing.com.ng/about-us/our-group-of-companies/agro-allied-division",
            industry: "Food and beverages",
            jobTitle: "Group Head, Commercial Operations, Strategy and Distributor Development (West Africa and Francophone Markets)",
            customerNote:
                "Our website is being rebuilt by our agency. Here is our official Instagram: https://www.instagram.com/africaprudentialagro_manufacturing_official/?igsh=MTd4ZW1xb3l6c2V6Zw%3D%3D and our LinkedIn page https://www.linkedin.com/company/africa-prudential-agricultural-products-and-allied-industries/",
        },
        status: "submitted",
        rounds: 2,
        daysAgo: 0,
    },
    {
        // Short, diacritic-heavy, no website
        slug: "worst-case-short",
        workspace: "Ọ̀ṣun Ẹ̀wà",
        admin: { name: "Jo Ọ̀ṣọ́", email: "jo@ewa.ng", username: "JoỌ̀ṣọ́" },
        request: { registeredName: "Ọ̀ṣun Ẹ̀wà Ltd", rcNumber: "BN3021", website: null, industry: "Other", jobTitle: "MD" },
        status: "needs_info",
        decisionMessage: LONG_MESSAGE,
        daysAgo: 1,
    },
    {
        // Rejected with a long, unbroken reason
        slug: "worst-case-rejected",
        workspace: "Dangote-Flour-Mills-Distribution-Partners-Kano-Kaduna-Katsina",
        admin: { name: "Abdulrahman Muhammad-Bello Danjuma", email: "abdulrahman.danjuma@dangoteflourdistributionpartners.ng", username: "AbdulrahmanMuhammad-BelloDanjuma" },
        request: {
            registeredName: "Dangote-Flour-Mills-Distribution-Partners-Kano-Kaduna-Katsina",
            rcNumber: "RC7720019",
            website: "dangote-flour-mills-distribution-partners-kano-kaduna-katsina.com.ng",
            industry: "FMCG",
            jobTitle: "Partner",
        },
        status: "rejected",
        decisionMessage:
            "We couldn't find RC7720019 on the CAC register (https://search.cac.gov.ng/home?searchTerm=RC7720019&searchType=registrationNumber), and the name suggests an affiliation with Dangote Flour Mills Plc that we couldn't confirm.",
        daysAgo: 3,
    },
    {
        // Approved, ordinary, to sit between the hard rows
        slug: "worst-case-approved",
        workspace: "Kano Pharma",
        admin: { name: "Amina Yusuf", email: "amina@kanopharma.ng", username: "AminaYusuf" },
        request: { registeredName: "Kano Pharma Limited", rcNumber: "RC501234", website: "kanopharma.ng", industry: "Pharmaceuticals", jobTitle: "CEO" },
        status: "approved",
        daysAgo: 6,
    },
];

// A busy day for the chart: 38 requests on one day, a few scattered elsewhere
for (let i = 0; i < 40; i++)
    seeds.push({
        slug: `worst-case-busy-${i}`,
        workspace: `Lagos Distributor ${i + 1}`,
        admin: { name: `Distributor Admin ${i + 1}`, email: `admin${i + 1}@lagosdistributor${i + 1}.ng`, username: `DistributorAdmin${i + 1}` },
        request: { registeredName: `Lagos Distributor ${i + 1} Limited`, rcNumber: `RC${300000 + i}`, website: null, industry: "FMCG", jobTitle: "Owner" },
        status: i % 3 === 0 ? "approved" : "submitted",
        daysAgo: i < 38 ? 9 : 20 + i,
    });

if (flag === "--huge")
    for (let i = 0; i < 230; i++)
        seeds.push({
            slug: `worst-case-huge-${i}`,
            workspace: `Bulk Test Company ${i + 1}`,
            admin: { name: `Bulk Admin ${i + 1}`, email: `admin@bulktest${i + 1}.ng`, username: `BulkAdmin${i + 1}` },
            request: { registeredName: `Bulk Test Company ${i + 1} Limited`, rcNumber: `RC${400000 + i}`, website: `bulktest${i + 1}.ng`, industry: "Manufacturing", jobTitle: "Director" },
            status: "submitted",
            daysAgo: 40 + (i % 50),
        });

let added = 0;
for (const seed of seeds) {
    const [exists] = await sql`select id from workspaces where slug = ${seed.slug}`;
    if (exists) continue;
    const decided = seed.status === "approved" || seed.status === "rejected";
    const [workspace] = await sql`insert into workspaces (name, slug, mode, created_at)
        values (${seed.workspace}, ${seed.slug}, ${seed.status === "approved" ? "production" : "sandbox"}, ${ago(seed.daysAgo + 2)}) returning id`;
    const userId = randomId();
    await sql`insert into users (id, name, email, email_verified, workspace_id, username, role)
        values (${userId}, ${seed.admin.name}, ${seed.admin.email}, true, ${workspace!.id}, ${seed.admin.username}, 'admin')`;
    await sql`insert into accounts (id, account_id, provider_id, user_id, password) values (${randomId()}, ${userId}, 'credential', ${userId}, ${password})`;

    const r = seed.request;
    const submittedAt = ago(seed.daysAgo);
    const [request] = await sql`insert into access_requests
        (workspace_id, status, registered_name, rc_number, website, industry, job_title, customer_note, submitted_by_id, submitted_at,
         checklist, decision_message, reviewed_by_id, reviewed_at)
        values (${workspace!.id}, ${seed.status}, ${r.registeredName}, ${r.rcNumber}, ${r.website}, ${r.industry}, ${r.jobTitle}, ${r.customerNote ?? null},
                ${userId}, ${submittedAt}, ${JSON.stringify(seed.status === "approved" ? ["identity", "registration", "presence", "authority"] : [])}::jsonb,
                ${seed.decisionMessage ?? null}, ${decided || seed.status === "needs_info" ? staff.id : null}, ${decided || seed.status === "needs_info" ? ago(seed.daysAgo, -2) : null})
        returning id`;

    // History: first request, review rounds, then the current state
    const events: [string, string, string | null, Date][] = [["submitted", userId, null, ago(seed.daysAgo + (seed.rounds ?? 0) * 2)]];
    for (let round = 0; round < (seed.rounds ?? 0); round++) {
        const at = seed.daysAgo + ((seed.rounds ?? 0) - round) * 2;
        events.push(["info_requested", staff.id, LONG_MESSAGE, ago(at, 20)]);
        events.push(["resubmitted", userId, round === (seed.rounds ?? 0) - 1 ? (r.customerNote ?? null) : "Updated the registered name.", ago(at - 1)]);
    }
    if (seed.status !== "submitted") events.push([seed.status === "needs_info" ? "info_requested" : seed.status, staff.id, seed.decisionMessage ?? null, ago(seed.daysAgo, -2)]);
    for (const [kind, actor, message, at] of events)
        await sql`insert into access_events (request_id, kind, actor_id, message, created_at) values (${request!.id}, ${kind}, ${actor}, ${message}, ${at})`;
    added++;
}
console.log(`Added ${added} worst-case workspaces with requests. Admins' password: sandbox-worst-1`);
