import type { AppIcon } from "@/components/icons";
import {
    AdjustmentsIcon,
    AiReportIcon,
    AuditIcon,
    BarChartIcon,
    BookmarkIcon,
    CatalogueIcon,
    CountsIcon,
    DeliveryIcon,
    DistributorIcon,
    ExceptionsIcon,
    ExportIcon,
    EyeLockIcon,
    HierarchyIcon,
    IntegrationsIcon,
    LibraryIcon,
    MovementsIcon,
    OrdersIcon,
    PaymentRecordsIcon,
    ReceivablesIcon,
    RepresentativesIcon,
    ReturnsIcon,
    RolesIcon,
    SalesIcon,
    ScheduleIcon,
    StockLocationIcon,
    StoreIcon,
    TargetIcon,
    TerritoriesIcon,
    UsersIcon,
    VisitActivityIcon,
    WorkflowIcon,
} from "@/components/icons";
/**
 * The app's sections: the rail tab that opens each one and its expanded-sidebar ("context drawer") items.
 * Titles and items come from the Figma frames "Expanded Sidebar - …" (nodes 122:3579 … 122:4003).
 */
export type SidebarItem = {
    label: string;
    /** Its icon in the drawer; null until one is drawn for it (the drawer shows a placeholder). */
    icon: AppIcon | null;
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

const section = (href: string, base: string, title: string, entries: [label: string, icon: AppIcon | null][], firstItemHref?: string): SidebarSection => ({
    href,
    base,
    title,
    items: entries.map(([label, icon], i) => {
        const slugPath = `${base}/${slug(label)}`;
        return { label, icon, slugPath, href: i === 0 && firstItemHref ? firstItemHref : slugPath };
    }),
});

export const SIDEBAR_SECTIONS: SidebarSection[] = [
    // The home page *is* Commercial overview, so opening the app lands on a drawer item.
    section(
        "/",
        "/overview",
        "Overview",
        [
            ["Commercial overview", BarChartIcon],
            ["Operational exceptions", ExceptionsIcon],
        ],
        "/",
    ),
    section("/customers", "/customers", "Distribution", [
        ["Distributor directory", DistributorIcon],
        ["Outlets", StoreIcon],
        ["Territories", TerritoriesIcon],
        ["Target management", TargetIcon],
    ]),
    section("/map", "/map", "Field Operations", [
        ["Representatives", RepresentativesIcon],
        ["Schedules", ScheduleIcon],
        ["Visit activity", VisitActivityIcon],
        ["Returns", ReturnsIcon],
    ]),
    section("/orders", "/orders", "Sales & Orders", [
        ["Sales performance", SalesIcon],
        ["Order register", OrdersIcon],
        ["Delivery tracking", DeliveryIcon],
    ]),
    section("/inventory", "/inventory", "Products & Inventory", [
        ["Product catalogue", CatalogueIcon],
        ["Stock by location", StockLocationIcon],
        ["Movements", MovementsIcon],
        ["Counts", CountsIcon],
        ["Adjustments", AdjustmentsIcon],
    ]),
    section("/payments", "/payments", "Finance", [
        ["Manufacturer receivables", ReceivablesIcon],
        ["Distributor payments", PaymentRecordsIcon],
        ["Visibility permissions", EyeLockIcon],
    ]),
    section("/reports", "/reports", "Reports", [
        ["Report library", LibraryIcon],
        ["Saved views", BookmarkIcon],
        ["Exports", ExportIcon],
        ["AI assisted reports", AiReportIcon],
    ]),
    // Figma "Expanded Sidebar - Setup" (122:4003); its tab sits at the bottom of the rail, above Settings.
    section("/setup", "/setup", "Setup", [
        ["Users", UsersIcon],
        ["Roles", RolesIcon],
        ["Hierarchy", HierarchyIcon],
        ["Workflow settings", WorkflowIcon],
        ["Integrations", IntegrationsIcon],
        ["Audit logs", AuditIcon],
    ]),
];

/** Items that only make sense for a company that sells through distributors. */
const DISTRIBUTOR_ITEMS = new Set(["/customers/distributor-directory", "/payments/distributor-payments"]);
/** What an item is called without distributors. Its address stays the same. */
const DIRECT_LABELS: Record<string, string> = { "/payments/manufacturer-receivables": "Receivables" };

/** The sections for a company that only sells straight to outlets. */
const DIRECT_SECTIONS: SidebarSection[] = SIDEBAR_SECTIONS.map((s) => ({
    ...s,
    items: s.items.filter((i) => !DISTRIBUTOR_ITEMS.has(i.slugPath)).map((i) => ({ ...i, label: DIRECT_LABELS[i.slugPath] ?? i.label })),
}));

/** The sections a workspace sees. Always one of two fixed lists, so a section can be compared with ===. */
export const sectionsFor = (distributorsEnabled: boolean) => (distributorsEnabled ? SIDEBAR_SECTIONS : DIRECT_SECTIONS);

/** "/" matches only the home page; every other route matches itself and anything under it. */
export const matchesRoute = (href: string, pathname: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

export const sectionByHref = (href: string, sections = SIDEBAR_SECTIONS) => sections.find((s) => s.href === href) ?? null;

/** The section a page belongs to: its tab route, or any of its item routes. */
export const sectionForPath = (pathname: string, sections = SIDEBAR_SECTIONS) =>
    sections.find((s) => matchesRoute(s.href, pathname) || matchesRoute(s.base, pathname)) ?? null;

/** Looks up an item page from its URL segments, for the [item] routes. */
export const findItem = (base: string, itemSlug: string, sections = SIDEBAR_SECTIONS) => {
    const s = sections.find((x) => x.base === base);
    const item = s?.items.find((i) => i.slugPath === `${base}/${itemSlug}`);
    return s && item ? { section: s, item } : null;
};

/** True when href is one of a section's item pages (used to validate remembered items). */
export const isItemOf = (section: SidebarSection, href: string) => section.items.some((i) => i.href === href);
