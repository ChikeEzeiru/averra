import { accessRequests, and, createDb, eq, like, notExists, or, sql, users, workspaces } from "@averra/db";
import { Hono } from "hono";
import { isPersonalEmail, normalizeEmail, normalizeSlug, PASSWORD_MAX, PASSWORD_MIN, slugFromCompany, usernameFromName, usernameProblem } from "../rules";
import { signedIn } from "./access";
import { createAuth } from "./auth";
import { alreadyRegisteredEmail, joinRequestEmail, sendEmail } from "./email";
import { cookiesOnly, EMAIL_PATTERN, fail, forwardHeaders, readBody, clientIp } from "./http";
import type { AccountEnv } from "./http";

/** Web-app cookies that belong to the signed-in person and go when they log out (see apps/web sidebar-cookie.ts). */
const SIGN_OUT_CLEARS = ["averra-sidebar", "averra-last-items"];

/**
 * "lafarge", or "lafarge-2" if that's taken, and so on. A sign-up nobody has verified doesn't get to
 * keep "lafarge": it moves to the numbered handle instead, so starting again (say, after a typo in the
 * email) gives the clean one. It's moved, not deleted, so its code still works.
 */
async function uniqueSlug(db: ReturnType<typeof createDb>, base: string) {
    const taken = new Set(
        (
            await db
                .select({ slug: workspaces.slug })
                .from(workspaces)
                .where(or(eq(workspaces.slug, base), like(workspaces.slug, `${base}-%`)))
        ).map((r) => r.slug),
    );
    // "averra" is the Averra team's own workspace
    taken.add("averra");
    if (!taken.has(base)) return base;
    let n = 2;
    while (taken.has(`${base}-${n}`)) n++;
    const numbered = `${base}-${n}`;

    // One statement, so an account verified a moment ago can't lose its handle
    const verifiedMember = db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.workspaceId, workspaces.id), eq(users.emailVerified, true)));
    const moved = await db
        .update(workspaces)
        .set({ slug: numbered })
        .where(and(eq(workspaces.slug, base), eq(workspaces.internal, false), notExists(verifiedMember)))
        .returning({ id: workspaces.id });
    return moved.length > 0 ? base : numbered;
}

/** The admin's username: their name without spaces, else the start of their email. */
function initialUsername(name: string, email: string) {
    const fromName = usernameFromName(name);
    if (!usernameProblem(fromName)) return fromName;
    const fromEmail = usernameFromName(email.slice(0, email.indexOf("@")));
    if (!usernameProblem(fromEmail)) return fromEmail;
    return `user${crypto.getRandomValues(new Uint32Array(1))[0]! % 100000}`;
}

/**
 * A customer workspace with this name (ignoring case and extra spaces) that someone has finished
 * setting up. Unfinished sign-ups don't count: they're replaced when someone starts again.
 */
async function findWorkspaceByName(db: ReturnType<typeof createDb>, name: string) {
    const normalized = name.trim().replace(/\s+/g, " ").toLowerCase();
    if (!normalized) return null;
    const [match] = await db
        .select({ id: workspaces.id, name: workspaces.name })
        .from(workspaces)
        .innerJoin(users, eq(users.workspaceId, workspaces.id))
        .where(
            and(
                eq(sql`lower(regexp_replace(trim(${workspaces.name}), '\\s+', ' ', 'g'))`, normalized),
                eq(workspaces.internal, false),
                eq(users.emailVerified, true),
            ),
        )
        .limit(1);
    return match ?? null;
}

export const authRoutes = new Hono<AccountEnv>()
    // Better Auth's own sign-up and code sign-in are off: accounts belong to workspaces (see below),
    // and every sign-in needs the password.
    .post("/api/auth/sign-up/email", (c) => c.notFound())
    .post("/api/auth/sign-in/email-otp", (c) => c.notFound())
    // Two-step sign-in goes through /api/two-step, which decides who may set it up
    .all("/api/auth/two-factor/*", (c) => c.notFound())
    .on(["GET", "POST"], "/api/auth/*", (c) => createAuth(c.env).handler(c.req.raw))

    /**
     * Create a workspace and its first admin. An email that already has a verified account gets a
     * clear "log in instead" answer (and its owner an email about the attempt). Because that tells
     * people who has an account, sign-up attempts are rate-limited per IP.
     */
    .post("/api/signup", async (c) => {
        const limit = await c.env.SIGNUP_LIMITER?.limit({ key: clientIp(c.req.raw.headers) });
        if (limit && !limit.success) return c.json({ error: { code: "rate_limited", message: "Too many attempts. Wait a minute and try again." } }, 429);
        const body = await readBody(c);
        const company = String(body.company ?? "").trim();
        const name = String(body.name ?? "")
            .trim()
            .replace(/\s+/g, " ");
        const email = normalizeEmail(String(body.email ?? ""));
        const password = String(body.password ?? "");

        if (!company) return fail(c, 400, "company_required", "You've not entered your company name", "company");
        if (!EMAIL_PATTERN.test(email)) return fail(c, 400, "email_invalid", "Enter a valid email, like elsa@company.com", "email");
        if (isPersonalEmail(email, c.env.PERSONAL_EMAIL_ALLOWLIST)) return fail(c, 400, "email_personal", "Use your work email, not a personal one", "email");
        if (!name) return fail(c, 400, "name_required", "You've not entered your full name", "name");
        if (password.length < PASSWORD_MIN) return fail(c, 400, "password_short", `Use at least ${PASSWORD_MIN} characters`, "password");
        if (password.length > PASSWORD_MAX) return fail(c, 400, "password_long", `Use at most ${PASSWORD_MAX} characters`, "password");

        const db = createDb(c.env.DATABASE_URL);
        const [existing] = await db
            .select({ id: users.id, verified: users.emailVerified, role: users.role, workspaceId: users.workspaceId, workspaceName: workspaces.name })
            .from(users)
            .innerJoin(workspaces, eq(workspaces.id, users.workspaceId))
            .where(eq(users.email, email));

        if (existing?.verified) {
            await sendEmail(c.env, { to: email, ...alreadyRegisteredEmail(existing.workspaceName) });
            return fail(c, 409, "email_registered", "This email already has an Averra account.", "email");
        }
        if (await findWorkspaceByName(db, company)) return fail(c, 409, "workspace_taken", "Workspace name already exists.", "company");

        // An unfinished sign-up (never verified) is replaced, so a typo in the company name can be fixed by starting again.
        if (existing && existing.role === "admin") await db.delete(workspaces).where(eq(workspaces.id, existing.workspaceId));

        const [workspace] = await db
            .insert(workspaces)
            .values({ name: company, slug: await uniqueSlug(db, slugFromCompany(company)) })
            .returning({ id: workspaces.id });
        try {
            const auth = createAuth(c.env, { workspaceId: workspace!.id, username: initialUsername(name, email), role: "admin" });
            await auth.api.signUpEmail({ body: { name, email, password }, headers: forwardHeaders(c.req.raw.headers) });
        } catch (error) {
            await db.delete(workspaces).where(eq(workspaces.id, workspace!.id));
            throw error;
        }
        return c.json({ ok: true, email });
    })

    /**
     * Someone whose company name was taken at sign-up asks to join that workspace. Its admins get an
     * email and decide whether to invite them. Answers the same way whatever happens, so it reveals
     * nothing about the workspace or its admins; rate-limited with sign-up.
     */
    .post("/api/join-requests", async (c) => {
        const limit = await c.env.SIGNUP_LIMITER?.limit({ key: clientIp(c.req.raw.headers) });
        if (limit && !limit.success) return c.json({ error: { code: "rate_limited", message: "Too many attempts. Wait a minute and try again." } }, 429);
        const body = await readBody(c);
        const company = String(body.company ?? "").trim();
        const name = String(body.name ?? "")
            .trim()
            .replace(/\s+/g, " ");
        const email = normalizeEmail(String(body.email ?? ""));
        if (!name) return fail(c, 400, "name_required", "You've not entered your full name", "name");
        if (!EMAIL_PATTERN.test(email)) return fail(c, 400, "email_invalid", "Enter a valid email, like elsa@company.com", "email");
        if (isPersonalEmail(email, c.env.PERSONAL_EMAIL_ALLOWLIST)) return fail(c, 400, "email_personal", "Use your work email, not a personal one", "email");

        const db = createDb(c.env.DATABASE_URL);
        const workspace = await findWorkspaceByName(db, company);
        if (workspace) {
            const admins = await db
                .select({ email: users.email })
                .from(users)
                .where(and(eq(users.workspaceId, workspace.id), eq(users.role, "admin"), eq(users.emailVerified, true)));
            for (const admin of admins) await sendEmail(c.env, { to: admin.email, ...joinRequestEmail({ name, email, workspace: workspace.name }) });
        }
        return c.json({ ok: true });
    })

    /**
     * Sign in with a work email, or with a username plus the workspace handle (usernames are only
     * unique inside a workspace). Either way the password check is Better Auth's, so sessions,
     * rate limits and the unverified-email rule behave the same.
     *
     * `twoStep` is what Averra staff do next: enter a "code", or "setup" the first time.
     */
    .post("/api/sign-in", async (c) => {
        const body = await readBody(c);
        const identifier = String(body.identifier ?? "").trim();
        const password = String(body.password ?? "");
        if (!identifier) return fail(c, 400, "identifier_required", "You've not entered your email or username", "identifier");
        if (!password) return fail(c, 400, "password_required", "You've not entered your password", "password");

        let email = normalizeEmail(identifier);
        if (!identifier.includes("@")) {
            const slug = normalizeSlug(String(body.workspace ?? ""));
            if (!slug) return fail(c, 400, "workspace_required", "You've not entered your workspace", "workspace");
            const [match] = await createDb(c.env.DATABASE_URL)
                .select({ email: users.email })
                .from(users)
                .innerJoin(workspaces, eq(workspaces.id, users.workspaceId))
                .where(and(eq(workspaces.slug, slug), eq(sql`lower(${users.username})`, identifier.toLowerCase())));
            // Unknown username: still run a password check, so the reply takes as long as a real one.
            email = match?.email ?? "nobody@averra.invalid";
        }

        const request = new Request(new URL("/api/auth/sign-in/email", c.env.BETTER_AUTH_URL), {
            method: "POST",
            headers: forwardHeaders(c.req.raw.headers),
            body: JSON.stringify({ email, password, rememberMe: body.remember !== false }),
        });
        const response = await createAuth(c.env).handler(request);
        if (response.ok) {
            const body = await response.clone().json<{ twoFactorRedirect?: boolean; user?: { id: string } }>();
            if (body.twoFactorRedirect) return cookiesOnly(response, { ok: true, twoStep: "code" });
            const [staff] = await createDb(c.env.DATABASE_URL)
                .select({ id: users.id })
                .from(users)
                .innerJoin(workspaces, eq(workspaces.id, users.workspaceId))
                .where(and(eq(users.id, body.user?.id ?? ""), eq(workspaces.internal, true)));
            return cookiesOnly(response, { ok: true, twoStep: staff ? "setup" : null });
        }

        const result = await response.json<{ code?: string }>().catch(() => ({}) as { code?: string });
        if (result.code === "EMAIL_NOT_VERIFIED")
            return c.json({ error: { code: "email_not_verified", message: "Confirm your email to continue. We've sent you a new code.", email } }, 403);
        if (response.status === 429) return c.json({ error: { code: "rate_limited", message: "Too many attempts. Wait a minute and try again." } }, 429);
        return identifier.includes("@")
            ? fail(c, 401, "invalid_credentials", "That email and password don't match", "password")
            : fail(c, 401, "invalid_credentials", "That workspace, username and password don't match", "password");
    })

    /** Confirm an email with its 6-digit code; signs the person in. */
    .post("/api/verify-email", async (c) => {
        const body = await readBody(c);
        const email = normalizeEmail(String(body.email ?? ""));
        const otp = String(body.code ?? "").replace(/\D/g, "");
        if (otp.length !== 6) return fail(c, 400, "code_invalid", "Enter the 6-digit code from the email", "code");
        const request = new Request(new URL("/api/auth/email-otp/verify-email", c.env.BETTER_AUTH_URL), {
            method: "POST",
            headers: forwardHeaders(c.req.raw.headers),
            body: JSON.stringify({ email, otp }),
        });
        const response = await createAuth(c.env).handler(request);
        if (response.ok) return cookiesOnly(response);
        const result = await response.json<{ code?: string }>().catch(() => ({}) as { code?: string });
        if (result.code === "TOO_MANY_ATTEMPTS" || response.status === 429)
            return fail(c, 403, "too_many_attempts", "Too many wrong codes. Send a new code and try again.", "code");
        if (result.code === "OTP_EXPIRED") return fail(c, 400, "code_expired", "That code has expired. Send a new one.", "code");
        return fail(c, 400, "code_wrong", "That code isn't right. Check the email and try again.", "code");
    })

    /** Send a fresh verification code. Always answers ok, so it can't reveal who has an account. */
    .post("/api/resend-code", async (c) => {
        const body = await readBody(c);
        const email = normalizeEmail(String(body.email ?? ""));
        if (EMAIL_PATTERN.test(email)) {
            const request = new Request(new URL("/api/auth/email-otp/send-verification-otp", c.env.BETTER_AUTH_URL), {
                method: "POST",
                headers: forwardHeaders(c.req.raw.headers),
                body: JSON.stringify({ email, type: "email-verification" }),
            });
            const response = await createAuth(c.env).handler(request);
            if (response.status === 429) return c.json({ error: { code: "rate_limited", message: "Wait a minute before asking for another code." } }, 429);
        }
        return c.json({ ok: true });
    })

    /** End the session. */
    .post("/api/sign-out", async (c) => {
        const request = new Request(new URL("/api/auth/sign-out", c.env.BETTER_AUTH_URL), {
            method: "POST",
            headers: forwardHeaders(c.req.raw.headers),
            body: "{}",
        });
        const response = cookiesOnly(await createAuth(c.env).handler(request));
        // Forget their sidebar choice and the page they last opened in each section, so the next person on this browser starts fresh.
        for (const name of SIGN_OUT_CLEARS) response.headers.append("set-cookie", `${name}=; Path=/; Max-Age=0; SameSite=Lax`);
        return response;
    })

    /** The signed-in person and their workspace, or 401. */
    .get("/api/me", async (c) => {
        const me = await signedIn(c);
        if (!me) return fail(c, 401, "signed_out", "You're not signed in");
        const [row] = await me.db
            .select({
                id: workspaces.id,
                name: workspaces.name,
                slug: workspaces.slug,
                mode: workspaces.mode,
                internal: workspaces.internal,
                // Header badge colour, fixed per workspace so every member sees the same one
                badgeColour: workspaces.badgeColour,
                distributorsEnabled: workspaces.distributorsEnabled,
                // Where the request for full access stands (null: not asked yet), for the sandbox banner
                access: accessRequests.status,
            })
            .from(workspaces)
            .leftJoin(accessRequests, eq(accessRequests.workspaceId, workspaces.id))
            .where(eq(workspaces.id, me.workspace.id));
        return c.json({ user: me.user, workspace: row });
    });
