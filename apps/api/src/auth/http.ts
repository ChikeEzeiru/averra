import type { Context } from "hono";
import type { AuthEnv } from "./auth";

/** Bindings the account routes use. */
export type AccountEnv = { Bindings: AuthEnv & { PERSONAL_EMAIL_ALLOWLIST?: string; SIGNUP_LIMITER?: RateLimit } };

/** The caller's IP, for rate limits. Cloudflare sets cf-connecting-ip; behind the web app's proxy it's x-forwarded-for. */
export function clientIp(headers: Headers) {
    return headers.get("cf-connecting-ip") ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** `{ error: { code, message, field? } }`, the one error shape the web app reads. */
export const fail = (c: Context, status: 400 | 401 | 403 | 404 | 409 | 410, code: string, message: string, field?: string) =>
    c.json({ error: { code, message, ...(field ? { field } : {}) } }, status);

/** A request body as loose key/values; a missing or broken body reads as empty. */
export const readBody = (c: Context) => c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);

/** Forward only what Better Auth needs to judge a request: origin, cookies, client details. */
export function forwardHeaders(from: Headers) {
    const headers = new Headers({ "content-type": "application/json" });
    for (const name of ["origin", "cookie", "user-agent", "x-forwarded-for", "cf-connecting-ip"]) {
        const value = from.get(name);
        if (value) headers.set(name, value);
    }
    return headers;
}

/** Pass Better Auth's cookies on (with `body` as the answer) but not its own body, which repeats the session token outside the httpOnly cookie. */
export function cookiesOnly(response: Response, body: Record<string, unknown> = { ok: true }) {
    const headers = new Headers({ "content-type": "application/json" });
    for (const cookie of response.headers.getSetCookie()) headers.append("set-cookie", cookie);
    return new Response(JSON.stringify(body), { status: 200, headers });
}
