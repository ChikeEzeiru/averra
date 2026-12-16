import { isItemOf, sectionByHref, SIDEBAR_SECTIONS } from "./sidebar-sections";

/*
 * Sidebar cookies. Kept in a plain module (not a "use client" one) so server code gets the real values.
 */

/** The person's drawer choice: "open" or "collapsed". */
export const SIDEBAR_COOKIE = "averra-sidebar";

/** The last item visited in each section, so a rail tab reopens where the person left off. */
export const LAST_ITEMS_COOKIE = "averra-last-items";

/** section href → last item href */
export type LastItems = Record<string, string>;

/**
 * Reads the cookie value, keeping only entries that name a real section and one of its items
 * (so a tampered cookie can never send a redirect anywhere else).
 */
export const parseLastItems = (raw: string | undefined): LastItems => {
    if (!raw) return {};
    try {
        const parsed: unknown = JSON.parse(decodeURIComponent(raw));
        if (!parsed || typeof parsed !== "object") return {};
        const out: LastItems = {};
        for (const [sectionHref, itemHref] of Object.entries(parsed as Record<string, unknown>)) {
            const section = sectionByHref(sectionHref);
            if (section && typeof itemHref === "string" && isItemOf(section, itemHref)) out[sectionHref] = itemHref;
        }
        return out;
    } catch {
        return {};
    }
};

export const serializeLastItems = (items: LastItems) => encodeURIComponent(JSON.stringify(items));

/** Where a section's rail tab (and its bare URL) should go: the remembered item, else the first. */
export const sectionLanding = (sectionHref: string, lastItems: LastItems) => {
    const section = SIDEBAR_SECTIONS.find((s) => s.href === sectionHref);
    if (!section) return sectionHref;
    return lastItems[sectionHref] ?? section.items[0].href;
};
