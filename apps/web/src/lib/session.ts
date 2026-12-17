import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";

const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8787";

export type Account = {
    user: { id: string; name: string; email: string; username: string; role: "admin" | "manager" | "sales_rep" | "distributor" };
    workspace: { id: string; name: string; slug: string; mode: "sandbox" | "production" };
};

/** The signed-in person and their workspace, or null. Looked up once per request. */
export const getAccount = cache(async (): Promise<Account | null> => {
    const cookie = (await cookies()).toString();
    // Also matches "__Secure-averra.session_token", the name used over HTTPS
    if (!cookie.includes("averra.session_token")) return null;
    const response = await fetch(`${API_URL}/api/me`, { headers: { cookie }, cache: "no-store" });
    if (!response.ok) return null;
    return response.json();
});
