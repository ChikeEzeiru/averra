import { accessEvents, accessRequests, and, createDb, desc, eq, gt, inArray, or, sessions, sql, users, workspaceActivity, workspaces } from "@averra/db";
import type { AccessEventKind, AccessStatus, Db } from "@averra/db";
import { Hono } from "hono";
import type { Context } from "hono";
import { INDUSTRIES, normalizeRcNumber, normalizeWebsite, requestReference, REVIEW_CHECKLIST } from "../rules";
import { createAuth } from "./auth";
import { accessApprovedEmail, accessInfoNeededEmail, accessReceivedEmail, accessRejectedEmail, sendEmail } from "./email";
import { fail, readBody } from "./http";
import type { AccountEnv } from "./http";

/**
 * Full access: a sandbox workspace's admin asks the Averra team to approve the company, and staff
 * (members of the internal Averra workspace) review it from /staff.
 */

const DAY = 24 * 60 * 60 * 1000;
/** Lagos is UTC+1 all year; days on the dashboard chart are Lagos days. */
const LAGOS_OFFSET = 60 * 60 * 1000;
const lagosDay = (date: Date) => new Date(date.getTime() + LAGOS_OFFSET).toISOString().slice(0, 10);

const CHECKLIST_KEYS: readonly string[] = REVIEW_CHECKLIST.map((item) => item.key);
const MESSAGE_MAX = 2000;
const NOTES_MAX = 5000;

/** The signed-in person with their workspace, or null. Averra staff only count once they've passed two-step sign-in. */
export async function signedIn(c: Context<AccountEnv>) {
    const session = await createAuth(c.env).api.getSession({ headers: c.req.raw.headers });
    if (!session) return null;
    const db = createDb(c.env.DATABASE_URL);
    const [found] = await db
        .select({ workspace: workspaces, secondStepAt: sessions.secondStepAt })
        .from(sessions)
        .innerJoin(users, eq(users.id, sessions.userId))
        .innerJoin(workspaces, eq(workspaces.id, users.workspaceId))
        .where(eq(sessions.id, session.session.id));
    if (!found || (found.workspace.internal && !found.secondStepAt)) return null;
    const { workspace } = found;
    const { id, name, email, username, role } = session.user;
    return { db, user: { id, name, email, username: username as string, role: role as string }, workspace };
}

/** The signed-in Averra staff member, or an error response to return. */
async function staffOnly(c: Context<AccountEnv>) {
    const me = await signedIn(c);
    if (!me) return { error: fail(c, 401, "signed_out", "You're not signed in") } as const;
    if (!me.workspace.internal) return { error: fail(c, 403, "not_staff", "Only the Averra team can review requests") } as const;
    return { me } as const;
}

const appLink = (c: Context<AccountEnv>, path: string) => new URL(path, c.env.BETTER_AUTH_URL).toString();

const logEvent = (db: Db, requestId: string, kind: AccessEventKind, actorId: string, message: string | null = null) =>
    db.insert(accessEvents).values({ requestId, kind, actorId, message });

/** Admins of a workspace: who hears about decisions and access. */
export async function workspaceAdmins(db: Db, workspaceId: string) {
    return db
        .select({ email: users.email })
        .from(users)
        .where(and(eq(users.workspaceId, workspaceId), eq(users.role, "admin"), eq(users.emailVerified, true)));
}

/** A tidy, length-limited message from a request body. */
const messageFrom = (value: unknown, max = MESSAGE_MAX) => String(value ?? "").trim().slice(0, max);

export const accessRoutes = new Hono<AccountEnv>()
    // -----------------------------------------------------------------------
    // Customers: request full access, see where it stands
    // -----------------------------------------------------------------------

    /** The workspace's request (if any), and whether the signed-in person can send or update it. */
    .get("/api/access", async (c) => {
        const me = await signedIn(c);
        if (!me) return fail(c, 401, "signed_out", "You're not signed in");
        const [request] = await me.db.select().from(accessRequests).where(eq(accessRequests.workspaceId, me.workspace.id));
        const isAdmin = me.user.role === "admin";
        const open = !request || request.status === "needs_info";
        return c.json({
            isAdmin,
            canSubmit: isAdmin && open && me.workspace.mode === "sandbox" && !me.workspace.internal,
            industries: INDUSTRIES,
            defaults: { registeredName: me.workspace.name },
            request: request
                ? {
                      reference: requestReference(request.number),
                      status: request.status,
                      registeredName: request.registeredName,
                      country: request.country,
                      rcNumber: request.rcNumber,
                      website: request.website,
                      industry: request.industry,
                      jobTitle: request.jobTitle,
                      submittedAt: request.submittedAt,
                      reviewedAt: request.reviewedAt,
                      decisionMessage: request.decisionMessage,
                  }
                : null,
        });
    })

    /** Send the request, or update it after the Averra team asked for more details. Admins only. */
    .post("/api/access", async (c) => {
        const me = await signedIn(c);
        if (!me) return fail(c, 401, "signed_out", "You're not signed in");
        if (me.user.role !== "admin") return fail(c, 403, "not_admin", "Only workspace admins can request full access");
        if (me.workspace.internal || me.workspace.mode !== "sandbox") return fail(c, 409, "already_live", "This workspace already has full access");

        const body = await readBody(c);
        const registeredName = messageFrom(body.registeredName, 200).replace(/\s+/g, " ");
        const rcNumber = normalizeRcNumber(String(body.rcNumber ?? ""));
        const website = normalizeWebsite(String(body.website ?? ""));
        const industry = String(body.industry ?? "");
        const jobTitle = messageFrom(body.jobTitle, 120).replace(/\s+/g, " ");
        const note = messageFrom(body.note);

        if (!registeredName) return fail(c, 400, "name_required", "Enter your company's name as registered with the CAC", "registeredName");
        if (!rcNumber) return fail(c, 400, "rc_invalid", "Enter your CAC number, like RC123456 or BN1234567", "rcNumber");
        if (website === null) return fail(c, 400, "website_invalid", "Enter a web address, like yourcompany.com", "website");
        if (!(INDUSTRIES as readonly string[]).includes(industry)) return fail(c, 400, "industry_required", "Choose your industry", "industry");
        if (!jobTitle) return fail(c, 400, "job_title_required", "Enter your position in the company", "jobTitle");

        const fields = { registeredName, rcNumber, website: website || null, industry, jobTitle, submittedById: me.user.id, submittedAt: new Date() };
        const [existing] = await me.db.select().from(accessRequests).where(eq(accessRequests.workspaceId, me.workspace.id));
        if (existing && existing.status !== "needs_info")
            return fail(
                c,
                409,
                "request_locked",
                existing.status === "rejected" ? "This request was declined. Contact Averra support to resolve it." : "Your request is with the Averra team",
            );

        if (existing?.status === "needs_info" && !note)
            return fail(c, 400, "note_required", "Tell the Averra team what you've changed or send what they asked for", "note");

        let request;
        if (existing) {
            // Back in the queue; the reviewer's checklist and notes stay.
            [request] = await me.db
                .update(accessRequests)
                .set({ ...fields, customerNote: note, status: "submitted" })
                .where(and(eq(accessRequests.id, existing.id), eq(accessRequests.status, "needs_info")))
                .returning();
            if (!request) return fail(c, 409, "request_locked", "Your request is with the Averra team");
            await logEvent(me.db, request.id, "resubmitted", me.user.id, note);
        } else {
            [request] = await me.db
                .insert(accessRequests)
                .values({ ...fields, workspaceId: me.workspace.id })
                .onConflictDoNothing({ target: accessRequests.workspaceId })
                .returning();
            if (!request) return fail(c, 409, "request_locked", "Your request is with the Averra team");
            await logEvent(me.db, request.id, "submitted", me.user.id);
        }

        await sendEmail(c.env, {
            to: me.user.email,
            ...accessReceivedEmail(me.workspace.name, requestReference(request.number), appLink(c, "/settings/access")),
        });
        return c.json({ ok: true, status: request.status }, existing ? 200 : 201);
    })

    // -----------------------------------------------------------------------
    // Averra staff: review requests
    // -----------------------------------------------------------------------

    /** Dashboard: the last 30 days in numbers, and every request (newest first), optionally filtered. */
    .get("/api/staff/requests", async (c) => {
        const result = await staffOnly(c);
        if ("error" in result) return result.error;
        const { db } = result.me;

        const since = new Date(Date.now() - 30 * DAY);
        const recent = await db
            .select({ kind: accessEvents.kind, createdAt: accessEvents.createdAt })
            .from(accessEvents)
            .where(and(gt(accessEvents.createdAt, since), inArray(accessEvents.kind, ["submitted", "approved", "rejected"])));

        // One bar per Lagos day, oldest first, today last.
        const days = Array.from({ length: 30 }, (_, i) => lagosDay(new Date(Date.now() - (29 - i) * DAY)));
        const perDay = new Map(days.map((d) => [d, 0]));
        for (const event of recent) if (event.kind === "submitted") perDay.set(lagosDay(event.createdAt), (perDay.get(lagosDay(event.createdAt)) ?? 0) + 1);

        const q = (c.req.query("q") ?? "").trim().toLowerCase().slice(0, 100);
        const status = c.req.query("status") as AccessStatus | undefined;
        const filters = [];
        if (status && (["submitted", "needs_info", "approved", "rejected"] as string[]).includes(status)) filters.push(eq(accessRequests.status, status));
        if (q) {
            const pattern = `%${q.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
            filters.push(
                or(
                    sql`lower(${accessRequests.registeredName}) like ${pattern}`,
                    sql`lower(${workspaces.name}) like ${pattern}`,
                    sql`lower(${accessRequests.rcNumber}) like ${pattern}`,
                    sql`lower(coalesce(${accessRequests.website}, '')) like ${pattern}`,
                ),
            );
        }

        const rows = await db
            .select({
                id: accessRequests.id,
                number: accessRequests.number,
                registeredName: accessRequests.registeredName,
                workspaceName: workspaces.name,
                industry: accessRequests.industry,
                website: accessRequests.website,
                submittedAt: accessRequests.submittedAt,
                status: accessRequests.status,
            })
            .from(accessRequests)
            .innerJoin(workspaces, eq(workspaces.id, accessRequests.workspaceId))
            .where(filters.length ? and(...filters) : undefined)
            .orderBy(desc(accessRequests.submittedAt))
            .limit(200);

        const [{ pending }] = (await db
            .select({ pending: sql<number>`count(*)::int` })
            .from(accessRequests)
            .where(eq(accessRequests.status, "submitted"))) as [{ pending: number }];

        return c.json({
            stats: {
                received: recent.filter((e) => e.kind === "submitted").length,
                pending,
                approved: recent.filter((e) => e.kind === "approved").length,
                rejected: recent.filter((e) => e.kind === "rejected").length,
            },
            daily: days.map((day) => ({ day, count: perDay.get(day) ?? 0 })),
            requests: rows.map(({ number, ...row }) => ({ ...row, reference: requestReference(number) })),
        });
    })

    /** One request in full, with the admin who sent it and its history. */
    .get("/api/staff/requests/:id", async (c) => {
        const result = await staffOnly(c);
        if ("error" in result) return result.error;
        const { db } = result.me;
        const id = c.req.param("id");
        if (!/^[0-9a-f-]{36}$/i.test(id)) return fail(c, 404, "request_missing", "That request doesn't exist");

        const [row] = await db
            .select({ request: accessRequests, workspace: { name: workspaces.name, slug: workspaces.slug, mode: workspaces.mode, createdAt: workspaces.createdAt } })
            .from(accessRequests)
            .innerJoin(workspaces, eq(workspaces.id, accessRequests.workspaceId))
            .where(eq(accessRequests.id, id));
        if (!row) return fail(c, 404, "request_missing", "That request doesn't exist");

        const [admin] = row.request.submittedById
            ? await db.select({ name: users.name, email: users.email }).from(users).where(eq(users.id, row.request.submittedById))
            : [];
        const history = await db
            .select({ kind: accessEvents.kind, message: accessEvents.message, createdAt: accessEvents.createdAt, actor: users.name })
            .from(accessEvents)
            .leftJoin(users, eq(users.id, accessEvents.actorId))
            .where(eq(accessEvents.requestId, id))
            .orderBy(desc(accessEvents.createdAt));

        const { number, workspaceId: _workspaceId, submittedById: _submittedById, reviewedById: _reviewedById, ...request } = row.request;
        return c.json({
            ...request,
            reference: requestReference(number),
            workspace: row.workspace,
            admin: admin ? { ...admin, jobTitle: row.request.jobTitle } : null,
            history,
            checklistItems: REVIEW_CHECKLIST,
        });
    })

    /** Save the reviewer's checklist and private notes as they work. */
    .patch("/api/staff/requests/:id", async (c) => {
        const result = await staffOnly(c);
        if ("error" in result) return result.error;
        const body = await readBody(c);
        const changes: { checklist?: string[]; reviewerNotes?: string } = {};
        if (Array.isArray(body.checklist)) changes.checklist = [...new Set(body.checklist.map(String))].filter((key) => CHECKLIST_KEYS.includes(key));
        if (typeof body.reviewerNotes === "string") changes.reviewerNotes = body.reviewerNotes.slice(0, NOTES_MAX);
        if (!Object.keys(changes).length) return c.json({ ok: true });
        const updated = await result.me.db
            .update(accessRequests)
            .set(changes)
            .where(eq(accessRequests.id, c.req.param("id")))
            .returning({ id: accessRequests.id });
        if (!updated.length) return fail(c, 404, "request_missing", "That request doesn't exist");
        return c.json({ ok: true });
    })

    /** Approve, ask for more details, or reject. Emails the workspace's admins. */
    .post("/api/staff/requests/:id/decision", async (c) => {
        const result = await staffOnly(c);
        if ("error" in result) return result.error;
        const { db, user } = result.me;
        const body = await readBody(c);
        const action = String(body.action ?? "");
        const message = messageFrom(body.message);
        if (!["approve", "request_info", "reject"].includes(action)) return fail(c, 400, "action_invalid", "Choose approve, request information or reject");
        if (action !== "approve" && !message)
            return fail(
                c,
                400,
                "message_required",
                action === "reject" ? "Tell the company why, so they know what to fix" : "Tell the company what you need from them",
                "message",
            );

        const [row] = await db
            .select({ request: accessRequests, workspaceName: workspaces.name })
            .from(accessRequests)
            .innerJoin(workspaces, eq(workspaces.id, accessRequests.workspaceId))
            .where(eq(accessRequests.id, c.req.param("id")));
        if (!row) return fail(c, 404, "request_missing", "That request doesn't exist");
        const { request } = row;
        if (request.status !== "submitted")
            return fail(c, 409, "request_closed", request.status === "needs_info" ? "Waiting for the company to send more details" : "This request has already been decided");
        if (action === "approve" && !CHECKLIST_KEYS.every((key) => request.checklist.includes(key)))
            return fail(c, 409, "checklist_incomplete", "Tick every item on the checklist before approving");

        const status: AccessStatus = action === "approve" ? "approved" : action === "reject" ? "rejected" : "needs_info";
        // Only the first reviewer to decide wins if two staff act at once.
        const [decided] = await db
            .update(accessRequests)
            .set({ status, decisionMessage: action === "approve" ? null : message, reviewedById: user.id, reviewedAt: new Date() })
            .where(and(eq(accessRequests.id, request.id), eq(accessRequests.status, "submitted")))
            .returning({ id: accessRequests.id });
        if (!decided) return fail(c, 409, "request_closed", "Someone has just decided this request. Reload to see it.");

        if (action === "approve") await db.update(workspaces).set({ mode: "production" }).where(eq(workspaces.id, request.workspaceId));
        await logEvent(db, request.id, action === "approve" ? "approved" : action === "reject" ? "rejected" : "info_requested", user.id, action === "approve" ? null : message);

        const reference = requestReference(request.number);
        const email =
            action === "approve"
                ? accessApprovedEmail(row.workspaceName, appLink(c, "/"))
                : action === "reject"
                  ? accessRejectedEmail(row.workspaceName, reference, message, c.env.SUPPORT_EMAIL)
                  : accessInfoNeededEmail(row.workspaceName, reference, message, appLink(c, "/settings/access"));
        for (const admin of await workspaceAdmins(db, request.workspaceId)) await sendEmail(c.env, { to: admin.email, ...email });
        return c.json({ ok: true, status });
    })

    /** Everything staff and companies have done, newest first: request decisions, and two-step resets on the team. */
    .get("/api/staff/activity", async (c) => {
        const result = await staffOnly(c);
        if ("error" in result) return result.error;
        const events = await result.me.db
            .select({
                id: accessEvents.id,
                kind: accessEvents.kind,
                message: accessEvents.message,
                createdAt: accessEvents.createdAt,
                actor: users.name,
                requestId: accessRequests.id,
                number: accessRequests.number,
                company: accessRequests.registeredName,
            })
            .from(accessEvents)
            .innerJoin(accessRequests, eq(accessRequests.id, accessEvents.requestId))
            .leftJoin(users, eq(users.id, accessEvents.actorId))
            .orderBy(desc(accessEvents.createdAt))
            .limit(200);
        const resets = await result.me.db
            .select({ id: workspaceActivity.id, createdAt: workspaceActivity.createdAt, actor: workspaceActivity.actorName, person: workspaceActivity.detail })
            .from(workspaceActivity)
            .where(and(eq(workspaceActivity.workspaceId, result.me.workspace.id), eq(workspaceActivity.action, "two_step_reset")))
            .orderBy(desc(workspaceActivity.createdAt))
            .limit(200);
        const all = [
            ...events.map(({ number, ...event }) => ({ ...event, reference: requestReference(number) })),
            ...resets.map((reset) => ({ ...reset, kind: "two_step_reset" as const })),
        ];
        return c.json({ events: all.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 200) });
    });
