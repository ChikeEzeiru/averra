import { and, createDb, eq, like, or, sql, users, workspaces } from "@averra/db";
import { Hono } from "hono";
import type { Context } from "hono";
import { isPersonalEmail, normalizeEmail, normalizeSlug, PASSWORD_MAX, PASSWORD_MIN, slugFromCompany, usernameFromName, usernameProblem } from "../rules";
import { createAuth } from "./auth";
import type { AuthEnv } from "./auth";
import { alreadyRegisteredEmail, sendEmail } from "./email";

type Env = { Bindings: AuthEnv & { PERSONAL_EMAIL_ALLOWLIST?: string } };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** `{ error: { code, message, field? } }`, the one error shape the web app reads. */
const fail = (c: Context, status: 400 | 401 | 403 | 404 | 409, code: string, message: string, field?: string) =>
    c.json({ error: { code, message, ...(field ? { field } : {}) } }, status);

/** Forward only what Better Auth needs to judge a request: origin, cookies, client details. */
function forwardHeaders(from: Headers) {
    const headers = new Headers({ "content-type": "application/json" });
    for (const name of ["origin", "cookie", "user-agent", "x-forwarded-for", "cf-connecting-ip"]) {
        const value = from.get(name);
        if (value) headers.set(name, value);
    }
    return headers;
}

/** Pass Better Auth's cookies on but not its body, which repeats the session token outside the httpOnly cookie. */
function cookiesOnly(response: Response) {
    const headers = new Headers({ "content-type": "application/json" });
    for (const cookie of response.headers.getSetCookie()) headers.append("set-cookie", cookie);
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
}

/** "lafarge", or "lafarge-2" if that's taken, and so on. */
async function uniqueSlug(db: ReturnType<typeof createDb>, base: string) {
    const taken = new Set(
        (await db.select({ slug: workspaces.slug }).from(workspaces).where(or(eq(workspaces.slug, base), like(workspaces.slug, `${base}-%`)))).map(
            (r) => r.slug,
        ),
    );
    if (!taken.has(base)) return base;
    for (let n = 2; ; n++) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
}

/** The admin's username: their name without spaces, else the start of their email. */
function initialUsername(name: string, email: string) {
    const fromName = usernameFromName(name);
    if (!usernameProblem(fromName)) return fromName;
    const fromEmail = usernameFromName(email.slice(0, email.indexOf("@")));
    if (!usernameProblem(fromEmail)) return fromEmail;
    return `user${crypto.getRandomValues(new Uint32Array(1))[0]! % 100000}`;
}

export const authRoutes = new Hono<Env>()
    // Better Auth's own sign-up and code sign-in are off: accounts belong to workspaces (see below),
    // and every sign-in needs the password.
    .post("/api/auth/sign-up/email", (c) => c.notFound())
    .post("/api/auth/sign-in/email-otp", (c) => c.notFound())
    .on(["GET", "POST"], "/api/auth/*", (c) => createAuth(c.env).handler(c.req.raw))

    /**
     * Create a workspace and its first admin. Answers the same way whether or not the email is
     * already registered, so the form can't be used to find out who has an account; an existing
     * owner gets an email about the attempt instead.
     */
    .post("/api/signup", async (c) => {
        const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
        const company = String(body.company ?? "").trim();
        const name = String(body.name ?? "").trim().replace(/\s+/g, " ");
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
            return c.json({ ok: true, email });
        }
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
     * Sign in with a work email, or with a username plus the workspace handle (usernames are only
     * unique inside a workspace). Either way the password check is Better Auth's, so sessions,
     * rate limits and the unverified-email rule behave the same.
     */
    .post("/api/sign-in", async (c) => {
        const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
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
        if (response.ok) return cookiesOnly(response);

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
        const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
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
        const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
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
        return cookiesOnly(await createAuth(c.env).handler(request));
    })

    /** The signed-in person and their workspace, or 401. */
    .get("/api/me", async (c) => {
        const session = await createAuth(c.env).api.getSession({ headers: c.req.raw.headers });
        if (!session) return fail(c, 401, "signed_out", "You're not signed in");
        const [workspace] = await createDb(c.env.DATABASE_URL)
            .select({ id: workspaces.id, name: workspaces.name, slug: workspaces.slug, mode: workspaces.mode })
            .from(workspaces)
            .where(eq(workspaces.id, session.user.workspaceId as string));
        const { id, name, email, username, role } = session.user;
        return c.json({ user: { id, name, email, username, role }, workspace });
    });
