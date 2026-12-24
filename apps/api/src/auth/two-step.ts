import { and, createDb, eq, sessions, sql, twoFactors, users, workspaces } from "@averra/db";
import { Hono } from "hono";
import type { Context } from "hono";
import { signedIn } from "./access";
import { createAuth } from "./auth";
import { sendEmail, twoStepOnEmail, twoStepResetEmail } from "./email";
import { cookiesOnly, fail, forwardHeaders, readBody } from "./http";
import type { AccountEnv } from "./http";
import { activityEntry } from "./setup-access";

/**
 * Two-step sign-in for the Averra team: a code from an authenticator app after the password.
 *
 * Better Auth checks the codes, but only asks for one when someone signs in with a password, and there are
 * other ways to start a session (an emailed code, for one). So passing the second step is recorded on the
 * session itself, and `signedIn` treats a staff session without it as signed out.
 *
 * Better Auth's own /two-factor routes are closed (see routes.ts); these are the only way in.
 */

/** Run one of Better Auth's two-factor routes with the caller's cookies. */
function callAuth(c: Context<AccountEnv>, path: string, body: unknown, { dropSession = false } = {}) {
    const headers = forwardHeaders(c.req.raw.headers);
    if (dropSession) {
        const kept = (headers.get("cookie") ?? "").split(/;\s*/).filter((cookie) => !/averra\.session_/.test(cookie));
        headers.set("cookie", kept.join("; "));
    }
    return createAuth(c.env).handler(
        new Request(new URL(`/api/auth/two-factor${path}`, c.env.BETTER_AUTH_URL), { method: "POST", headers, body: JSON.stringify(body) }),
    );
}

/** Record that the session this response signs in has passed the second step. */
async function markSession(c: Context<AccountEnv>, response: Response) {
    const token = response.headers
        .getSetCookie()
        .map((cookie) => cookie.match(/^(?:__Secure-)?averra\.session_token=([^;]+)/)?.[1])
        .filter((value) => value !== undefined)
        .map((value) => decodeURIComponent(value).split(".")[0]!)
        .at(-1);
    if (!token) throw new Error("Two-step sign-in returned no session");
    const marked = await createDb(c.env.DATABASE_URL)
        .update(sessions)
        .set({ secondStepAt: sql`now()` })
        .where(eq(sessions.token, token))
        .returning({ id: sessions.id });
    if (!marked.length) throw new Error("Two-step sign-in returned an unknown session");
}

/** What went wrong, in our words. */
async function problem(c: Context<AccountEnv>, response: Response, wrongCode: string) {
    const { code } = await response.json<{ code?: string }>().catch(() => ({}) as { code?: string });
    if (code === "INVALID_CODE" || code === "INVALID_BACKUP_CODE") return fail(c, 400, "code_wrong", wrongCode, "code");
    if (code === "ACCOUNT_TEMPORARILY_LOCKED") return fail(c, 403, "locked", "Too many wrong codes. Wait 15 minutes and try again.", "code");
    if (response.status === 429) return fail(c, 403, "rate_limited", "Too many attempts. Wait a few seconds and try again.", "code");
    if (code === "TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE") return fail(c, 401, "start_again", "Too many wrong codes. Log in again to continue.");
    if (code === "INVALID_TWO_FACTOR_COOKIE") return fail(c, 401, "start_again", "That took too long. Log in again to continue.");
    console.error("Two-step sign-in failed", response.status, code);
    return fail(c, 400, "two_step_failed", "Something went wrong. Log in again to continue.");
}

/** Staff who have given their password but not set up two-step sign-in yet. */
async function settingUp(c: Context<AccountEnv>) {
    const session = await createAuth(c.env).api.getSession({ headers: c.req.raw.headers });
    if (!session) return { error: fail(c, 401, "start_again", "Log in again to continue.") } as const;
    const [staff] = await createDb(c.env.DATABASE_URL)
        .select({ id: users.id, email: users.email, on: users.twoFactorEnabled })
        .from(users)
        .innerJoin(workspaces, eq(workspaces.id, users.workspaceId))
        .where(and(eq(users.id, session.user.id), eq(workspaces.internal, true)));
    if (!staff) return { error: fail(c, 403, "not_staff", "Two-step sign-in is only for the Averra team") } as const;
    // Changing an existing set-up would let someone with only the password swap in their own phone
    if (staff.on) return { error: fail(c, 409, "already_on", "Two-step sign-in is already on. Log in again to continue.") } as const;
    return { staff } as const;
}

export const twoStepRoutes = new Hono<AccountEnv>()
    /** Begin set-up: a new secret for the authenticator app, and backup codes. Nothing is on until it's confirmed. */
    .post("/api/two-step/start", async (c) => {
        const result = await settingUp(c);
        if ("error" in result) return result.error;
        const { password } = await readBody(c);
        const response = await callAuth(c, "/enable", { password: String(password ?? ""), method: "totp" });
        if (!response.ok) return problem(c, response, "");
        const { totpURI, backupCodes } = await response.json<{ totpURI: string; backupCodes: string[] }>();
        c.header("cache-control", "no-store");
        return c.json({ uri: totpURI, secret: new URL(totpURI).searchParams.get("secret"), backupCodes });
    })

    /** Finish set-up with a first code from the app. */
    .post("/api/two-step/confirm", async (c) => {
        const result = await settingUp(c);
        if ("error" in result) return result.error;
        const { code } = await readBody(c);
        const response = await callAuth(c, "/verify-totp", { code: String(code ?? "").replace(/\D/g, "") });
        if (!response.ok) return problem(c, response, "That code isn't right. Check your app and try the newest one.");
        await markSession(c, response);
        // They're signed in either way, so a failed email is only logged
        await sendEmail(c.env, { to: result.staff.email, ...twoStepOnEmail() }).catch((error) => console.error("Two-step email failed", error));
        return cookiesOnly(response);
    })

    /** The second step of signing in: a code from the app, or one of the backup codes. */
    .post("/api/two-step/verify", async (c) => {
        const body = await readBody(c);
        // Without the session cookie, so this always goes through the sign-in path, which limits wrong guesses
        const backup = String(body.backupCode ?? "")
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, "");
        const response = backup
            ? await callAuth(c, "/verify-backup-code", { code: `${backup.slice(0, 5)}-${backup.slice(5)}` }, { dropSession: true })
            : await callAuth(c, "/verify-totp", { code: String(body.code ?? "").replace(/\D/g, "") }, { dropSession: true });
        if (!response.ok)
            return problem(
                c,
                response,
                backup ? "That backup code isn't right, or it's been used" : "That code isn't right. Check your app and try the newest one.",
            );
        await markSession(c, response);
        return cookiesOnly(response);
    })

    /**
     * For someone who has lost both their phone and their backup codes: another Averra admin clears their two-step
     * sign-in, and they set it up again the next time they log in. Never your own, or a borrowed session could
     * swap in a new phone.
     */
    .post("/api/two-step/reset", async (c) => {
        const me = await signedIn(c);
        if (!me) return fail(c, 401, "signed_out", "You're not signed in");
        if (!me.workspace.internal || me.user.role !== "admin") return fail(c, 403, "not_admin", "Only Averra admins can reset two-step sign-in");
        const userId = String((await readBody(c)).userId ?? "");
        if (userId === me.user.id) return fail(c, 403, "own_account", "Ask another Averra admin to reset yours");
        const [person] = await me.db
            .select({ id: users.id, name: users.name, email: users.email, on: users.twoFactorEnabled })
            .from(users)
            .where(and(eq(users.id, userId), eq(users.workspaceId, me.workspace.id)));
        if (!person) return fail(c, 404, "person_missing", "They're no longer on the team");
        if (!person.on) return fail(c, 409, "not_on", `${person.name} hasn't set up two-step sign-in, so there's nothing to reset`);

        await me.db.batch([
            me.db.delete(twoFactors).where(eq(twoFactors.userId, person.id)),
            me.db.update(users).set({ twoFactorEnabled: false }).where(eq(users.id, person.id)),
            me.db.delete(sessions).where(eq(sessions.userId, person.id)),
            activityEntry({ ...me, grant: null }, "two_step_reset", person.name),
        ]);
        // The reset has happened either way, so a failed email is only logged
        const link = new URL(`/login?email=${encodeURIComponent(person.email)}`, c.env.BETTER_AUTH_URL).toString();
        await sendEmail(c.env, { to: person.email, ...twoStepResetEmail(me.user.name, link) }).catch((error) => console.error("Two-step email failed", error));
        return c.json({ ok: true });
    });
