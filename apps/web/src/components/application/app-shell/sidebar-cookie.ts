import { isItemOf, sectionByHref } from "./sidebar-sections";
import type { SidebarSection } from "./sidebar-sections";

/*
 * Sidebar cookies. Kept in a plain module (not a "use client" one) so server code gets the real values.
 */

/**
 * The person's drawer choice, saved as "<user id>:open" or "<user id>:collapsed" so it only applies
 * to them. Cleared on log out with the last items below.
 */
export const SIDEBAR_COOKIE = "averra-sidebar";

/** `userId`'s saved drawer choice: true for collapsed, false for open, null when they haven't chosen (or it's someone else's). */
export const parseSidebarChoice = (raw: string | undefined, userId: string): boolean | null => {
    const [owner, choice] = (raw ?? "").split(":");
    if (owner !== userId) return null;
    return choice === "collapsed" ? true : choice === "open" ? false : null;
};

export const serializeSidebarChoice = (collapsed: boolean, userId: string) => `${userId}:${collapsed ? "collapsed" : "open"}`;

/**
 * The last item visited in each section, so a rail tab reopens where the person left off.
 * It records whose history it is and is ignored for anyone else (say, after a session expires
 * and someone else logs in on the same browser). The API also clears it on log out
 * (SIGN_OUT_CLEARS in apps/api/src/auth/routes.ts).
 */
export const LAST_ITEMS_COOKIE = "averra-last-items";

/** section href → last item href */
export type LastItems = Record<string, string>;

/**
 * Reads the cookie value for `userId`: empty when it belongs to someone else. Keeps only entries
 * that name a real section and one of its items (so a tampered cookie can never send a redirect
 * anywhere else).
 */
export const parseLastItems = (raw: string | undefined, userId: string): LastItems => {
    if (!raw) return {};
    try {
        const parsed = JSON.parse(decodeURIComponent(raw)) as { user?: unknown; items?: unknown } | null;
        if (!parsed || parsed.user !== userId || !parsed.items || typeof parsed.items !== "object") return {};
        const out: LastItems = {};
        for (const [sectionHref, itemHref] of Object.entries(parsed.items as Record<string, unknown>)) {
            const section = sectionByHref(sectionHref);
            if (section && typeof itemHref === "string" && isItemOf(section, itemHref)) out[sectionHref] = itemHref;
        }
        return out;
    } catch {
        return {};
    }
};

export const serializeLastItems = (items: LastItems, userId: string) => encodeURIComponent(JSON.stringify({ user: userId, items }));

/**
 * Where a section's rail tab (and its bare URL) should go: the remembered item, else the first.
 * `sections` are the ones this workspace sees; an item remembered from before it was hidden is skipped.
 */
export const sectionLanding = (sectionHref: string, lastItems: LastItems, sections: SidebarSection[]) => {
    const section = sectionByHref(sectionHref, sections);
    if (!section) return sectionHref;
    const last = lastItems[sectionHref];
    return last && isItemOf(section, last) ? last : section.items[0].href;
};
