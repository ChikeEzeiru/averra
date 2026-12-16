/**
 * The app's sections: the rail tab that opens each one and its expanded-sidebar ("context drawer") items.
 * Titles and items come from the Figma frames "Expanded Sidebar - …" (nodes 122:3579 … 122:4003).
 */
export type SidebarItem = {
    label: string;
    /** Where the item lives. Usually `${base}/${slug}`; Overview's first item is the home page, "/". */
    href: string;
    /** The `${base}/${slug}` address, which redirects to href when the two differ. */
    slugPath: string;
};

export type SidebarSection = {
    /** Route of the rail tab that owns this section. */
    href: string;
    /** Folder the items live under (same as href, except Overview, whose tab is "/"). */
    base: string;
    title: string;
    items: SidebarItem[];
};

const slug = (label: string) =>
    label
        .toLowerCase()
        .replace(/&/g, "and")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

const section = (href: string, base: string, title: string, labels: string[], firstItemHref?: string): SidebarSection => ({
    href,
    base,
    title,
    items: labels.map((label, i) => {
        const slugPath = `${base}/${slug(label)}`;
        return { label, slugPath, href: i === 0 && firstItemHref ? firstItemHref : slugPath };
    }),
});

export const SIDEBAR_SECTIONS: SidebarSection[] = [
    // The home page *is* Commercial overview, so opening the app lands on a drawer item.
    section("/", "/overview", "Overview", ["Commercial overview", "Operational exceptions"], "/"),
    section("/customers", "/customers", "Distribution", ["Distributor directory", "Outlets", "Territories", "Target management"]),
    section("/map", "/map", "Field Operations", ["Representatives", "Schedules", "Visit activity", "Returns"]),
    section("/orders", "/orders", "Sales & Orders", ["Sales performance", "Order register", "Delivery tracking"]),
    section("/inventory", "/inventory", "Products & Inventory", ["Product catalogue", "Stock by location", "Movements", "Counts", "Adjustments"]),
    section("/payments", "/payments", "Finance", ["Manufacturer receivables", "Distributor payment records", "Visibility permissions"]),
    section("/reports", "/reports", "Reports", ["Report library", "Saved views", "Exports", "AI assisted reports"]),
    // Figma "Expanded Sidebar - Setup" (122:4003); its tab sits at the bottom of the rail, above Settings.
    section("/setup", "/setup", "Setup", ["Users", "Roles", "Hierarchy", "Workflow settings", "Integrations", "Audit logs"]),
];

/** "/" matches only the home page; every other route matches itself and anything under it. */
export const matchesRoute = (href: string, pathname: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

export const sectionByHref = (href: string) => SIDEBAR_SECTIONS.find((s) => s.href === href) ?? null;

/** The section a page belongs to: its tab route, or any of its item routes. */
export const sectionForPath = (pathname: string) =>
    SIDEBAR_SECTIONS.find((s) => matchesRoute(s.href, pathname) || matchesRoute(s.base, pathname)) ?? null;

/** Looks up an item page from its URL segments, for the [item] routes. */
export const findItem = (base: string, itemSlug: string) => {
    const s = SIDEBAR_SECTIONS.find((x) => x.base === base);
    const item = s?.items.find((i) => i.slugPath === `${base}/${itemSlug}`);
    return s && item ? { section: s, item } : null;
};

/** True when href is one of a section's item pages (used to validate remembered items). */
export const isItemOf = (section: SidebarSection, href: string) => section.items.some((i) => i.href === href);
