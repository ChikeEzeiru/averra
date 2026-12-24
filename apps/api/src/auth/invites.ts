import { and, asc, createDb, eq, gt, invitations, isNull, sql, users, workspaces } from "@averra/db";
import type { Db } from "@averra/db";
import { Hono } from "hono";
import type { Context } from "hono";
import {
    INVITE_DAYS,
    allowsPersonalEmail,
    isPersonalEmail,
    normalizeEmail,
    PASSWORD_MAX,
    PASSWORD_MIN,
    ROLE_LABELS,
    ROLES,
    rolesFor,
    SANDBOX_MEMBER_LIMIT,
    SANDBOX_ROLES,
    STAFF_ROLES,
    USERNAME_TAKEN,
    usernameFromName,
    usernameProblem,
} from "../rules";
import type { Role } from "../rules";
import { signedIn } from "./access";
import { createAuth } from "./auth";
import { inviteEmail, sendEmail } from "./email";
import { cookiesOnly, EMAIL_PATTERN, fail, forwardHeaders, readBody } from "./http";
import type { AccountEnv } from "./http";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const toHex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");

/** A fresh link token (sent once, by email) and the hash stored in its place. */
async function newToken() {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    const token = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return { token, tokenHash: await hashToken(token) };
}
const hashToken = async (token: string) => toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));

const inviteExpiry = () => new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000);

/** The signed-in person, or null. */
async function currentUser(c: Context<AccountEnv>) {
    const me = await signedIn(c);
    if (!me) return null;
    const { id, name, role } = me.user;
    return { id, name, workspaceId: me.workspace.id, role: role as Role };
}

/** True if someone in the workspace already uses this username (ignoring case). */
async function usernameTaken(db: Db, workspaceId: string, username: string) {
    const [row] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.workspaceId, workspaceId), eq(sql`lower(${users.username})`, username.toLowerCase())));
    return !!row;
}

/** "AdaOkafor", or "AdaOkafor2" if that's taken in the workspace, and so on. */
async function suggestUsername(db: Db, workspaceId: string, name: string) {
    let base = usernameFromName(name);
    if (usernameProblem(base)) base = "member";
    if (!(await usernameTaken(db, workspaceId, base))) return base;
    for (let n = 2; n < 100; n++) if (!(await usernameTaken(db, workspaceId, `${base}${n}`))) return `${base}${n}`;
    return `${base}${Date.now() % 10000}`;
}

/** An open invite (not accepted, revoked or expired) found by the token in its link. */
async function inviteByToken(db: Db, token: string) {
    if (!token) return null;
    const [row] = await db
        .select({
            invite: invitations,
            workspaceName: workspaces.name,
            workspaceSlug: workspaces.slug,
            inviterName: users.name,
        })
        .from(invitations)
        .innerJoin(workspaces, eq(workspaces.id, invitations.workspaceId))
        .leftJoin(users, eq(users.id, invitations.invitedById))
        .where(eq(invitations.tokenHash, await hashToken(token)));
    return row ?? null;
}

/** Why an invite can't be used, or null when it can. */
function inviteProblem(invite: { acceptedAt: Date | null; revokedAt: Date | null; expiresAt: Date }) {
    if (invite.acceptedAt) return { code: "invite_used", message: "This invite has already been used. Log in instead." };
    if (invite.revokedAt) return { code: "invite_revoked", message: "This invite was cancelled. Ask your workspace admin for a new one." };
    if (invite.expiresAt < new Date()) return { code: "invite_expired", message: "This invite has expired. Ask your workspace admin to send a new one." };
    return null;
}

async function sendInvite(c: Context<AccountEnv>, args: { email: string; inviter: string; workspace: string; role: Role; token: string }) {
    const link = new URL(`/invite/${args.token}`, c.env.BETTER_AUTH_URL).toString();
    await sendEmail(c.env, { to: args.email, ...inviteEmail({ inviter: args.inviter, workspace: args.workspace, role: ROLE_LABELS[args.role], link }) });
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

export const inviteRoutes = new Hono<AccountEnv>()
    /** The workspace's people and open invites, and what the signed-in person may do about them. */
    .get("/api/team", async (c) => {
        const me = await currentUser(c);
        if (!me) return fail(c, 401, "signed_out", "You're not signed in");
        const db = createDb(c.env.DATABASE_URL);
        const [workspace] = await db.select({ mode: workspaces.mode, internal: workspaces.internal, distributorsEnabled: workspaces.distributorsEnabled }).from(workspaces).where(eq(workspaces.id, me.workspaceId));
        const members = await db
            .select({ id: users.id, name: users.name, email: users.email, username: users.username, role: users.role, joinedAt: users.createdAt, twoStep: users.twoFactorEnabled })
            .from(users)
            .where(and(eq(users.workspaceId, me.workspaceId), eq(users.emailVerified, true)))
            .orderBy(asc(users.createdAt));
        const invites = await db
            .select({ id: invitations.id, name: invitations.name, email: invitations.email, role: invitations.role, expiresAt: invitations.expiresAt, sentAt: invitations.updatedAt })
            .from(invitations)
            .where(and(eq(invitations.workspaceId, me.workspaceId), isNull(invitations.acceptedAt), isNull(invitations.revokedAt)))
            .orderBy(asc(invitations.createdAt));

        const sandbox = workspace?.mode !== "production";
        const isAdmin = me.role === "admin";
        const openInvites = invites.filter((i) => i.expiresAt > new Date()).length;
        const seatsLeft = sandbox ? Math.max(0, SANDBOX_MEMBER_LIMIT - members.length - openInvites) : null;
        return c.json({
            // Only the Averra team uses two-step sign-in
            members: members.map(({ twoStep, ...m }) => ({ ...m, twoStep: workspace?.internal ? twoStep : null })),
            invites: invites.map((i) => ({ ...i, expired: i.expiresAt <= new Date() })),
            me: { id: me.id, isAdmin },
            sandbox,
            canInvite: isAdmin && (seatsLeft === null || seatsLeft > 0),
            seatsLeft,
            roles: workspace?.internal ? STAFF_ROLES : sandbox ? SANDBOX_ROLES : rolesFor(workspace?.distributorsEnabled ?? true),
            distributorsEnabled: workspace?.distributorsEnabled ?? true,
        });
    })

    /** Invite someone by email. Admins only; in the sandbox, one other admin at most. */
    .post("/api/invites", async (c) => {
        const me = await currentUser(c);
        if (!me) return fail(c, 401, "signed_out", "You're not signed in");
        if (me.role !== "admin") return fail(c, 403, "not_admin", "Only workspace admins can invite people");

        const body = await readBody(c);
        const name = String(body.name ?? "").trim().replace(/\s+/g, " ");
        const email = normalizeEmail(String(body.email ?? ""));
        const role = String(body.role ?? "") as Role;
        if (!name) return fail(c, 400, "name_required", "You've not entered their full name", "name");
        if (!EMAIL_PATTERN.test(email)) return fail(c, 400, "email_invalid", "Enter a valid email, like elsa@company.com", "email");
        if (!ROLES.includes(role)) return fail(c, 400, "role_invalid", "Choose a role", "role");
        if (!allowsPersonalEmail(role) && isPersonalEmail(email, c.env.PERSONAL_EMAIL_ALLOWLIST))
            return fail(c, 400, "email_personal", "Use their work email. Only sales reps can use a personal one.", "email");

        const db = createDb(c.env.DATABASE_URL);
        const [workspace] = await db.select().from(workspaces).where(eq(workspaces.id, me.workspaceId));
        if (!workspace) return fail(c, 404, "workspace_missing", "Workspace not found");
        if (workspace.internal && !STAFF_ROLES.includes(role)) return fail(c, 400, "role_unavailable", "Averra team members are admins or managers", "role");
        if (!rolesFor(workspace.distributorsEnabled).includes(role))
            return fail(c, 400, "role_unavailable", "Turn on distributors in Workflow settings to invite one", "role");

        const [existingUser] = await db.select({ workspaceId: users.workspaceId }).from(users).where(eq(users.email, email));
        if (existingUser)
            return fail(
                c,
                409,
                "email_taken",
                existingUser.workspaceId === workspace.id ? "They're already in this workspace" : "This email already belongs to another Averra workspace",
                "email",
            );

        // An earlier invite to this address that ran out of time makes way for the new one.
        const [open] = await db
            .select({ id: invitations.id, workspaceId: invitations.workspaceId, expiresAt: invitations.expiresAt })
            .from(invitations)
            .where(and(eq(sql`lower(${invitations.email})`, email), isNull(invitations.acceptedAt), isNull(invitations.revokedAt)));
        if (open && open.expiresAt > new Date())
            return fail(
                c,
                409,
                "already_invited",
                open.workspaceId === workspace.id ? "They've already been invited. Resend the invite instead." : "This email already has an invite to another workspace",
                "email",
            );
        if (open) await db.update(invitations).set({ revokedAt: new Date() }).where(eq(invitations.id, open.id));

        if (workspace.mode === "sandbox") {
            if (!SANDBOX_ROLES.includes(role))
                return fail(c, 400, "role_sandbox", "Until Averra approves your workspace, you can only invite another admin", "role");
            const [{ members }] = (await db
                .select({ members: sql<number>`count(*)::int` })
                .from(users)
                .where(eq(users.workspaceId, workspace.id))) as [{ members: number }];
            const [{ open }] = (await db
                .select({ open: sql<number>`count(*)::int` })
                .from(invitations)
                .where(
                    and(eq(invitations.workspaceId, workspace.id), isNull(invitations.acceptedAt), isNull(invitations.revokedAt), gt(invitations.expiresAt, new Date())),
                )) as [{ open: number }];
            if (members + open >= SANDBOX_MEMBER_LIMIT)
                return fail(c, 409, "sandbox_full", "Until Averra approves your workspace, it can have two admins: you and one person you invite");
        }

        const { token, tokenHash } = await newToken();
        const [invite] = await db
            .insert(invitations)
            .values({ workspaceId: workspace.id, email, name, role, invitedById: me.id, tokenHash, expiresAt: inviteExpiry() })
            .returning({ id: invitations.id });
        await sendInvite(c, { email, inviter: me.name, workspace: workspace.name, role, token });
        return c.json({ ok: true, id: invite!.id }, 201);
    })

    /** Send a fresh link (the old one stops working) and restart the 7 days. */
    .post("/api/invites/:id/resend", async (c) => {
        const me = await currentUser(c);
        if (!me) return fail(c, 401, "signed_out", "You're not signed in");
        if (me.role !== "admin") return fail(c, 403, "not_admin", "Only workspace admins can manage invites");
        const db = createDb(c.env.DATABASE_URL);
        const [row] = await db
            .select({ invite: invitations, workspaceName: workspaces.name })
            .from(invitations)
            .innerJoin(workspaces, eq(workspaces.id, invitations.workspaceId))
            .where(and(eq(invitations.id, c.req.param("id")), eq(invitations.workspaceId, me.workspaceId)));
        if (!row || row.invite.acceptedAt || row.invite.revokedAt) return fail(c, 404, "invite_missing", "That invite no longer exists");

        const { token, tokenHash } = await newToken();
        await db.update(invitations).set({ tokenHash, expiresAt: inviteExpiry(), invitedById: me.id }).where(eq(invitations.id, row.invite.id));
        await sendInvite(c, { email: row.invite.email, inviter: me.name, workspace: row.workspaceName, role: row.invite.role, token });
        return c.json({ ok: true });
    })

    /** Cancel an invite; its link stops working. */
    .post("/api/invites/:id/revoke", async (c) => {
        const me = await currentUser(c);
        if (!me) return fail(c, 401, "signed_out", "You're not signed in");
        if (me.role !== "admin") return fail(c, 403, "not_admin", "Only workspace admins can manage invites");
        const db = createDb(c.env.DATABASE_URL);
        const updated = await db
            .update(invitations)
            .set({ revokedAt: new Date() })
            .where(and(eq(invitations.id, c.req.param("id")), eq(invitations.workspaceId, me.workspaceId), isNull(invitations.acceptedAt), isNull(invitations.revokedAt)))
            .returning({ id: invitations.id });
        if (!updated.length) return fail(c, 404, "invite_missing", "That invite no longer exists");
        return c.json({ ok: true });
    })

    /** What the accept page shows: who invited them, to which workspace, and a suggested username. */
    .get("/api/invites/token/:token", async (c) => {
        const db = createDb(c.env.DATABASE_URL);
        const found = await inviteByToken(db, c.req.param("token"));
        if (!found) return fail(c, 404, "invite_missing", "This invite link isn't valid. Check you copied the whole link from the email.");
        const problem = inviteProblem(found.invite);
        if (problem) return fail(c, 410, problem.code, problem.message);
        return c.json({
            name: found.invite.name,
            email: found.invite.email,
            role: found.invite.role,
            roleLabel: ROLE_LABELS[found.invite.role],
            workspace: { name: found.workspaceName, slug: found.workspaceSlug },
            inviter: found.inviterName,
            suggestedUsername: await suggestUsername(db, found.invite.workspaceId, found.invite.name),
        });
    })

    /** Live username check for the accept page: format, then whether the workspace already has it. */
    .get("/api/invites/token/:token/username", async (c) => {
        const username = (c.req.query("username") ?? "").trim();
        const problem = usernameProblem(username);
        if (problem) return c.json({ available: false, message: problem });
        const db = createDb(c.env.DATABASE_URL);
        const found = await inviteByToken(db, c.req.param("token"));
        if (!found || inviteProblem(found.invite)) return fail(c, 410, "invite_unusable", "This invite can no longer be used");
        const taken = await usernameTaken(db, found.invite.workspaceId, username);
        return c.json(taken ? { available: false, message: USERNAME_TAKEN } : { available: true });
    })

    /** Create the account from an invite and sign the person in. The invite link proves the email, so no code is needed. */
    .post("/api/invites/accept", async (c) => {
        const body = await readBody(c);
        const token = String(body.token ?? "");
        const name = String(body.name ?? "").trim().replace(/\s+/g, " ");
        const username = String(body.username ?? "").trim();
        const password = String(body.password ?? "");

        const db = createDb(c.env.DATABASE_URL);
        const found = await inviteByToken(db, token);
        if (!found) return fail(c, 404, "invite_missing", "This invite link isn't valid");
        const problem = inviteProblem(found.invite);
        if (problem) return fail(c, 410, problem.code, problem.message);

        if (!name) return fail(c, 400, "name_required", "You've not entered your full name", "name");
        const usernameError = usernameProblem(username);
        if (usernameError) return fail(c, 400, "username_invalid", usernameError, "username");
        if (await usernameTaken(db, found.invite.workspaceId, username)) return fail(c, 409, "username_taken", USERNAME_TAKEN, "username");
        if (password.length < PASSWORD_MIN) return fail(c, 400, "password_short", `Use at least ${PASSWORD_MIN} characters`, "password");
        if (password.length > PASSWORD_MAX) return fail(c, 400, "password_long", `Use at most ${PASSWORD_MAX} characters`, "password");
        const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, found.invite.email));
        if (existing) return fail(c, 409, "email_taken", "This email already has an Averra account. Log in instead.");

        // Claim the invite first, so two tabs can't both use it.
        const claimed = await db
            .update(invitations)
            .set({ acceptedAt: new Date() })
            .where(and(eq(invitations.id, found.invite.id), isNull(invitations.acceptedAt), isNull(invitations.revokedAt)))
            .returning({ id: invitations.id });
        if (!claimed.length) return fail(c, 410, "invite_used", "This invite has already been used. Log in instead.");

        const auth = createAuth(c.env, { workspaceId: found.invite.workspaceId, username, role: found.invite.role });
        const ctx = await auth.$context;
        try {
            const user = await ctx.internalAdapter.createUser({ email: found.invite.email, name, emailVerified: true }, { method: "email-password" });
            await ctx.internalAdapter.linkAccount({ userId: user.id, providerId: "credential", accountId: user.id, password: await ctx.password.hash(password) });
        } catch (error) {
            // Give the invite back so they can try again
            await db.update(invitations).set({ acceptedAt: null }).where(eq(invitations.id, found.invite.id));
            if (String(error).includes("users_workspace_username_key")) return fail(c, 409, "username_taken", USERNAME_TAKEN, "username");
            throw error;
        }

        // Averra staff log in themselves next, which is where two-step sign-in is set up
        const [joined] = await db.select({ internal: workspaces.internal }).from(workspaces).where(eq(workspaces.id, found.invite.workspaceId));
        if (joined?.internal) return c.json({ ok: true, logIn: found.invite.email });

        // Sign in through Better Auth so the session cookie is set the usual way.
        const signIn = await createAuth(c.env).handler(
            new Request(new URL("/api/auth/sign-in/email", c.env.BETTER_AUTH_URL), {
                method: "POST",
                headers: forwardHeaders(c.req.raw.headers),
                body: JSON.stringify({ email: found.invite.email, password, rememberMe: true }),
            }),
        );
        return cookiesOnly(signIn);
    });
