/**
 * Calls to the API from the browser. Requests go to this app's own /api/* (proxied to the API
 * Worker, see next.config.ts), so the session cookie travels with them.
 */

export type ApiError = { code: string; message: string; field?: string; email?: string };
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

export async function apiPost<T = { ok: true }>(path: string, body: unknown = {}): Promise<ApiResult<T>> {
    try {
        const response = await fetch(path, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body),
            credentials: "same-origin",
        });
        const json = (await response.json().catch(() => null)) as { error?: ApiError } | null;
        if (response.ok) return { ok: true, data: json as T };
        return { ok: false, error: json?.error ?? { code: "unknown", message: "Something went wrong. Try again." } };
    } catch {
        return { ok: false, error: { code: "network", message: "Can't reach Averra. Check your connection and try again." } };
    }
}
