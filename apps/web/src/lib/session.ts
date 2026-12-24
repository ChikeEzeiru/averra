import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8787";

export type Account = {
    user: { id: string; name: string; email: string; username: string; role: "admin" | "manager" | "sales_rep" | "distributor" };
    workspace: {
        id: string;
        name: string;
        slug: string;
        mode: "sandbox" | "production";
        /** Averra's own team: staff, who work in /staff rather than the customer app. */
        internal: boolean;
        /** Background of the header badge: stored on the workspace, the same for every member. */
        badgeColour: string;
        /** Whether the company sells through distributors; off hides distributor pages and the Distributor role. */
        distributorsEnabled: boolean;
        /** Where the request for full access stands; null until the admin sends one. */
        access: "submitted" | "needs_info" | "approved" | "rejected" | null;
    };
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

/** For the login, sign-up and verify pages: someone already signed in goes straight to the app. */
export async function redirectIfSignedIn() {
    if (await getAccount()) redirect("/");
}

export type InviteDetails = {
    name: string;
    email: string;
    roleLabel: string;
    workspace: { name: string; slug: string };
    inviter: string | null;
    suggestedUsername: string;
};

/** The invite behind a link, or why it can't be used. */
export async function getInvite(token: string): Promise<{ ok: true; invite: InviteDetails } | { ok: false; message: string }> {
    const response = await fetch(`${API_URL}/api/invites/token/${encodeURIComponent(token)}`, { cache: "no-store" }).catch(() => null);
    if (!response) return { ok: false, message: "Can't reach Averra right now. Try again in a moment." };
    const json = (await response.json().catch(() => null)) as (InviteDetails & { error?: { message?: string } }) | null;
    if (response.ok && json) return { ok: true, invite: json };
    return { ok: false, message: json?.error?.message ?? "This invite can't be used." };
}
