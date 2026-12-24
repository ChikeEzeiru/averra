import {
    and,
    desc,
    distributors,
    eq,
    gt,
    isNull,
    locations,
    lte,
    outlets,
    outletTypes,
    people,
    products,
    setupAccessGrants,
    sql,
    users,
    workspaceActivity,
    workspaces,
} from "@averra/db";
import type { ActivityAction, Db } from "@averra/db";
import { Hono } from "hono";
import type { Context } from "hono";
import { signedIn, workspaceAdmins } from "./access";
import { sendEmail, setupAccessEndedEmail, setupAccessStartedEmail } from "./email";
import type { MailEnv } from "./email";
import { fail, readBody } from "./http";
import type { AccountEnv } from "./http";

/**
 * Setup pages, and who may work on them: the company's own admins, and Averra staff the company has let in
 * for a limited time. Staff keep their own login and reach nothing else: every other route goes by the
 * signed-in person's own workspace.
 */

const GRANT_DAYS = 14;
const NOTE_MAX = 1000;
const DAY = 24 * 60 * 60 * 1000;

type SignedIn = NonNullable<Awaited<ReturnType<typeof signedIn>>>;

export type SetupAccess = {
    db: Db;
    user: SignedIn["user"];
    /** The workspace being set up. For staff this is the company's, not their own. */
    workspace: SignedIn["workspace"];
    /** Set when the person is Averra staff helping. */
    grant: { id: string; expiresAt: Date } | null;
};

/**
 * Every setup route starts here. Company admins need nothing extra; staff name the company with
 * `?workspace=<handle>`. Permission is read from the database on each request, so ending it works at once.
 * Pass `companyOnly` for what staff may prepare but not do, such as importing a file.
 */
export async function setupAccess(c: Context<AccountEnv>, { companyOnly = false } = {}): Promise<{ error: Response } | { access: SetupAccess }> {
    const me = await signedIn(c);
    if (!me) return { error: fail(c, 401, "signed_out", "You're not signed in") };
    const { db, user } = me;
    const handle = c.req.query("workspace");

    if (!me.workspace.internal) {
        // The same answer whether or not the other company exists
        if (handle && handle !== me.workspace.slug) return { error: fail(c, 404, "workspace_missing", "That workspace doesn't exist") };
        if (user.role !== "admin") return { error: fail(c, 403, "not_admin", "Only workspace admins can open setup") };
        if (me.workspace.mode !== "production") return { error: fail(c, 403, "not_approved", "Setup opens once your company is approved") };
        return { access: { db, user, workspace: me.workspace, grant: null } };
    }

    if (user.role !== "admin") return { error: fail(c, 403, "not_helper", "Only Averra admins can help with setup") };
    if (!handle) return { error: fail(c, 400, "workspace_required", "Choose a company to help") };
    const [found] = await db
        .select({ workspace: workspaces, grant: { id: setupAccessGrants.id, expiresAt: setupAccessGrants.expiresAt } })
        .from(setupAccessGrants)
        .innerJoin(workspaces, eq(workspaces.id, setupAccessGrants.workspaceId))
        .where(and(eq(workspaces.slug, handle), eq(workspaces.mode, "production"), isOpen()));
    if (!found) return { error: fail(c, 403, "no_setup_access", "This company hasn't given Averra access to its setup, or the access has ended") };
    if (companyOnly) return { error: fail(c, 403, "company_only", "Only the company's own admins can do this") };
    return { access: { db, user, ...found } };
}

/** Neither ended nor run out, by the database's clock. */
const isOpen = () => and(isNull(setupAccessGrants.endedAt), gt(setupAccessGrants.expiresAt, sql`now()`));

/** An entry for the company's activity record. Send it in the same `db.batch` as the change, so neither happens alone. */
export const activityEntry = ({ db, user, workspace, grant }: SetupAccess, action: ActivityAction, detail: string | null = null) =>
    db.insert(workspaceActivity).values({
        workspaceId: workspace.id,
        actorId: user.id,
        actorName: user.name,
        byAverra: grant !== null,
        grantId: grant?.id,
        action,
        detail,
    });

/** Tell the company's admins. The change is already saved, so a failed email is logged rather than reported as a failed change. */
async function emailAdmins(env: MailEnv, db: Db, workspaceId: string, email: { subject: string; text: string; html: string }) {
    const admins = await workspaceAdmins(db, workspaceId);
    const results = await Promise.allSettled(admins.map((admin) => sendEmail(env, { to: admin.email, ...email })));
    for (const result of results) if (result.status === "rejected") console.error("Setup access email failed", result.reason);
}

async function openGrant(db: Db, workspaceId: string) {
    const [grant] = await db
        .select({
            id: setupAccessGrants.id,
            note: setupAccessGrants.note,
            startedAt: setupAccessGrants.createdAt,
            expiresAt: setupAccessGrants.expiresAt,
            startedBy: users.name,
        })
        .from(setupAccessGrants)
        .leftJoin(users, eq(users.id, setupAccessGrants.grantedById))
        .where(and(eq(setupAccessGrants.workspaceId, workspaceId), isOpen()));
    return grant ?? null;
}

export const setupAccessRoutes = new Hono<AccountEnv>()
    // -----------------------------------------------------------------------
    // The company: let Averra in, see what they did, end it
    // -----------------------------------------------------------------------

    .get("/api/setup/averra-access", async (c) => {
        const result = await setupAccess(c, { companyOnly: true });
        if ("error" in result) return result.error;
        const { db, workspace } = result.access;
        const [grant, activity] = await Promise.all([
            openGrant(db, workspace.id),
            db
                .select({
                    id: workspaceActivity.id,
                    actor: workspaceActivity.actorName,
                    byAverra: workspaceActivity.byAverra,
                    action: workspaceActivity.action,
                    detail: workspaceActivity.detail,
                    createdAt: workspaceActivity.createdAt,
                })
                .from(workspaceActivity)
                .where(eq(workspaceActivity.workspaceId, workspace.id))
                .orderBy(desc(workspaceActivity.createdAt))
                .limit(100),
        ]);
        return c.json({ days: GRANT_DAYS, grant, activity });
    })

    .post("/api/setup/averra-access", async (c) => {
        const result = await setupAccess(c, { companyOnly: true });
        if ("error" in result) return result.error;
        const { access } = result;
        const { db, user, workspace } = access;
        const { note } = await readBody(c);
        const alreadyOn = () => fail(c, 409, "already_on", "Averra already has access to your setup");
        if (await openGrant(db, workspace.id)) return alreadyOn();

        const expiresAt = new Date(Date.now() + GRANT_DAYS * DAY);
        try {
            await db.batch([
                db
                    .update(setupAccessGrants)
                    .set({ endedAt: sql`${setupAccessGrants.expiresAt}` })
                    .where(
                        and(eq(setupAccessGrants.workspaceId, workspace.id), isNull(setupAccessGrants.endedAt), lte(setupAccessGrants.expiresAt, sql`now()`)),
                    ),
                db.insert(setupAccessGrants).values({
                    workspaceId: workspace.id,
                    grantedById: user.id,
                    note: typeof note === "string" ? note.trim().slice(0, NOTE_MAX) || null : null,
                    expiresAt,
                }),
                activityEntry(access, "setup_access_started"),
            ]);
        } catch (error) {
            // Two admins at once: the database keeps one
            if (await openGrant(db, workspace.id)) return alreadyOn();
            throw error;
        }
        const link = new URL("/setup", c.env.BETTER_AUTH_URL).toString();
        await emailAdmins(c.env, db, workspace.id, setupAccessStartedEmail(workspace.name, user.name, expiresAt, link));
        return c.json({ ok: true, expiresAt }, 201);
    })

    .post("/api/setup/averra-access/end", async (c) => {
        const result = await setupAccess(c, { companyOnly: true });
        if ("error" in result) return result.error;
        const { access } = result;
        const { db, user, workspace } = access;
        const grant = await openGrant(db, workspace.id);
        if (!grant) return fail(c, 409, "already_off", "Averra doesn't have access to your setup");
        await db.batch([
            db
                .update(setupAccessGrants)
                .set({ endedAt: sql`now()`, endedById: user.id })
                .where(and(eq(setupAccessGrants.id, grant.id), isNull(setupAccessGrants.endedAt))),
            activityEntry(access, "setup_access_ended"),
        ]);
        await emailAdmins(c.env, db, workspace.id, setupAccessEndedEmail(workspace.name, user.name));
        return c.json({ ok: true });
    })

    // -----------------------------------------------------------------------
    // Both: the setup itself
    // -----------------------------------------------------------------------

    /** How much of the setup is filled in. Staff opening it for the first time under a grant is recorded. */
    .get("/api/setup/summary", async (c) => {
        const result = await setupAccess(c);
        if ("error" in result) return result.error;
        const { access } = result;
        const { db, user, workspace, grant } = access;
        if (grant) {
            const [seen] = await db
                .select({ id: workspaceActivity.id })
                .from(workspaceActivity)
                .where(
                    and(
                        eq(workspaceActivity.workspaceId, workspace.id),
                        eq(workspaceActivity.grantId, grant.id),
                        eq(workspaceActivity.actorId, user.id),
                        eq(workspaceActivity.action, "setup_opened"),
                    ),
                )
                .limit(1);
            if (!seen) await activityEntry(access, "setup_opened");
        }
        const [locationCount, outletTypeCount, productCount, distributorCount, peopleCount, outletCount] = await Promise.all(
            [locations, outletTypes, products, distributors, people, outlets].map((table) =>
                db.$count(table, and(eq(table.workspaceId, workspace.id), isNull(table.archivedAt))),
            ),
        );
        return c.json({
            workspace: { name: workspace.name, slug: workspace.slug, distributorsEnabled: workspace.distributorsEnabled },
            helping: grant ? { expiresAt: grant.expiresAt } : null,
            counts: {
                locations: locationCount,
                outletTypes: outletTypeCount,
                products: productCount,
                distributors: distributorCount,
                people: peopleCount,
                outlets: outletCount,
            },
        });
    })

    // -----------------------------------------------------------------------
    // Averra staff: who has asked for help
    // -----------------------------------------------------------------------

    .get("/api/staff/setup", async (c) => {
        const me = await signedIn(c);
        if (!me) return fail(c, 401, "signed_out", "You're not signed in");
        if (!me.workspace.internal || me.user.role !== "admin") return fail(c, 403, "not_helper", "Only Averra admins can help with setup");
        const companies = await me.db
            .select({
                name: workspaces.name,
                slug: workspaces.slug,
                note: setupAccessGrants.note,
                startedBy: users.name,
                startedAt: setupAccessGrants.createdAt,
                expiresAt: setupAccessGrants.expiresAt,
            })
            .from(setupAccessGrants)
            .innerJoin(workspaces, eq(workspaces.id, setupAccessGrants.workspaceId))
            .leftJoin(users, eq(users.id, setupAccessGrants.grantedById))
            .where(and(eq(workspaces.mode, "production"), isOpen()))
            .orderBy(desc(setupAccessGrants.createdAt));
        return c.json({ companies });
    });
