"use client";

import { usePathname } from "next/navigation";
import { Fragment, createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Button as AriaButton, Link as AriaLink } from "react-aria-components";
import { moduleForPath } from "./rail-modules";
import { sectionByHref } from "./sidebar-sections";
import { useSidebar } from "./sidebar-state";

export type Crumb = { label: string; href?: string };

type PageCrumbs = { title: string; trail: Crumb[] } | null;

/**
 * Lets the page's PageHeader tell the app header (which sits above the page, in the shell) what the
 * current page is called and what its parents are. Outside the app shell (e.g. /staff) it does nothing.
 */
const PageCrumbsContext = createContext<{ page: PageCrumbs; setPage: (page: PageCrumbs) => void }>({ page: null, setPage: () => {} });

export const PageCrumbsProvider = ({ children }: { children: ReactNode }) => {
    const [page, setPage] = useState<PageCrumbs>(null);
    return <PageCrumbsContext.Provider value={{ page, setPage }}>{children}</PageCrumbsContext.Provider>;
};

/**
 * Trails of 4 steps or more collapse their middle into "…": the module (where you are) and the last two
 * steps (this page and the one you'd go back to) stay; what's between them is the least useful.
 */
const MAX_VISIBLE = 3;

const crumbFocus = "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";

const Chevron = () => (
    <li aria-hidden className="flex shrink-0">
        <img src="/ui/breadcrumb-chevron.svg" alt="" width={16} height={16} className="size-3.5 opacity-80" />
    </li>
);

/**
 * Breadcrumbs in the app header's left slot (Figma "Search and Context header", 256:13711):
 * module › drawer item or parents › current page, in the header's 13.5px type.
 * The module and parents are neutral-500 links; the current page is neutral-900.
 *
 * - A page reached from the drawer: module › drawer item (Setup › Users).
 * - A sub-page with a trail: module › parents › page (Customers › Outlets › Lekki Mart).
 * - A page with no drawer item (Settings › Full access), or the module's own page (Notifications).
 */
export const HeaderBreadcrumbs = () => {
    const pathname = usePathname();
    const { page } = useContext(PageCrumbsContext);
    const { landingFor, sections } = useSidebar();
    const [expanded, setExpanded] = useState(false);
    // Collapse again on the next page
    const [expandedFor, setExpandedFor] = useState(pathname);
    if (expandedFor !== pathname) {
        setExpandedFor(pathname);
        setExpanded(false);
    }

    const railModule = moduleForPath(pathname);
    if (!railModule) return null;
    const section = sectionByHref(railModule.href, sections);
    // A module with a drawer opens its last-visited (or first) item, like its rail tab.
    const moduleHref = section ? landingFor(railModule.href) : railModule.href;
    const drawerItem = section?.items.find((item) => item.href === pathname || item.slugPath === pathname) ?? null;

    let after: Crumb[];
    if (page && page.trail.length > 0) after = [...page.trail, { label: page.title }];
    else if (drawerItem) after = [{ label: drawerItem.label }];
    else if (page && page.title !== railModule.label) after = [{ label: page.title }];
    else after = [];

    const all: Crumb[] = [{ label: railModule.label, href: after.length > 0 ? moduleHref : undefined }, ...after];
    const collapse = !expanded && all.length > MAX_VISIBLE;
    // Collapsed: module, "…", parent, current page.
    const shown: (Crumb | "ellipsis")[] = collapse ? [all[0], "ellipsis", all[all.length - 2], all[all.length - 1]] : all;

    return (
        <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex min-w-0 items-center gap-0.5">
                {shown.map((crumb, i) => {
                    const isCurrent = i === shown.length - 1;
                    return (
                        <Fragment key={crumb === "ellipsis" ? "ellipsis" : `${crumb.label}-${i}`}>
                            {i > 0 && <Chevron />}
                            <li className={isCurrent ? "flex min-w-0" : "flex shrink-0"}>
                                {crumb === "ellipsis" ? (
                                    <AriaButton
                                        onPress={() => setExpanded(true)}
                                        aria-label={`Show ${all.length - 3} more`}
                                        className={`cursor-pointer rounded-xs px-1 py-0.5 text-sm text-neutral-500 transition duration-100 ease-linear hover:text-neutral-800 ${crumbFocus}`}
                                    >
                                        …
                                    </AriaButton>
                                ) : isCurrent ? (
                                    <span aria-current="page" title={crumb.label} className="truncate px-1 py-0.5 text-sm text-neutral-900">
                                        {crumb.label}
                                    </span>
                                ) : crumb.href ? (
                                    <AriaLink
                                        href={crumb.href}
                                        className={`rounded-xs px-1 py-0.5 text-sm whitespace-nowrap text-neutral-500 transition duration-100 ease-linear hover:text-neutral-800 ${crumbFocus}`}
                                    >
                                        {crumb.label}
                                    </AriaLink>
                                ) : (
                                    <span className="px-1 py-0.5 text-sm whitespace-nowrap text-neutral-500">{crumb.label}</span>
                                )}
                            </li>
                        </Fragment>
                    );
                })}
            </ol>
        </nav>
    );
};

/**
 * Top of every page body: the page title, with room for actions on the right. The breadcrumbs for
 * the page live in the app header; this passes them up.
 *
 * @param title    the current page: the page's h1 (and the breadcrumbs' last step)
 * @param trail    this page's parents below the module, for sub-pages you click into
 *                 (e.g. [{ label: "Outlets", href: "/customers/outlets" }] above "Lekki Mart")
 * @param actions  buttons for the title row's right-hand side, e.g. "Add outlet"
 */
export const PageHeader = ({ title, trail, actions }: { title: string; trail?: Crumb[]; actions?: ReactNode }) => {
    const { setPage } = useContext(PageCrumbsContext);
    // Compare by content so a new [] each render doesn't loop
    const trailKey = JSON.stringify(trail ?? []);
    useEffect(() => {
        setPage({ title, trail: JSON.parse(trailKey) as Crumb[] });
        return () => setPage(null);
    }, [setPage, title, trailKey]);

    return (
        // Figma "Page header": 32px side padding.
        <div className="flex flex-col gap-4 px-8 pt-6">
            {/* Title row wraps actions below the title when space runs out (20px row gap, 16px column gap). */}
            <div className="flex flex-wrap items-start gap-x-4 gap-y-5">
                <h1 className="min-w-80 flex-1 text-display-xs font-medium text-neutral-900">{title}</h1>
                {actions && <div className="flex shrink-0 items-center gap-3">{actions}</div>}
            </div>
        </div>
    );
};
