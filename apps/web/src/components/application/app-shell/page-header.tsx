"use client";

import { usePathname } from "next/navigation";
import { Fragment, useState } from "react";
import type { ReactNode } from "react";
import { Button as AriaButton, Link as AriaLink } from "react-aria-components";
import { moduleForPath } from "./rail-modules";
import { sectionByHref } from "./sidebar-sections";
import { useSidebar } from "./sidebar-state";

export type Crumb = { label: string; href?: string };

/** Trails longer than this (parents + current page, not counting the module icon) collapse their middle into "…". */
const MAX_VISIBLE = 3;

const crumbFocus = "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";

const Chevron = () => (
    <li aria-hidden className="flex shrink-0">
        <img src="/ui/breadcrumb-chevron.svg" alt="" width={16} height={16} className="size-4" />
    </li>
);

/**
 * Breadcrumbs (Figma "Header section", node 235:2740; colours from "Breadcrumbs", 234:2474):
 * module icon › parents › current page, each a small button with 6px corners, 4px apart.
 * Module icon: 20px, neutral-400, 4px padding. Text crumbs: 8px × 4px padding, 14/20.
 * Parents neutral-400; "…" semibold neutral-500; current page medium graphite-700, no background,
 * −0.28px tracking, ligatures off. 16px chevrons (neutral-300).
 */
const Breadcrumbs = ({ crumbs, current }: { crumbs: Crumb[]; current: string }) => {
    const [expanded, setExpanded] = useState(false);
    const railModule = moduleForPath(usePathname());
    const { landingFor } = useSidebar();
    const ModuleIcon = railModule?.icon;
    // A module with a drawer opens its last-visited (or first) item, like its rail tab.
    const moduleHref = railModule ? (sectionByHref(railModule.href) ? landingFor(railModule.href) : railModule.href) : "/";
    const all = [...crumbs, { label: current }];
    const collapse = !expanded && all.length > MAX_VISIBLE;
    // Collapsed: first parent, "…", current page (as in the design).
    const shown: (Crumb | "ellipsis")[] = collapse ? [all[0], "ellipsis", all[all.length - 1]] : all;

    return (
        <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1">
                {railModule && ModuleIcon && (
                    <li className="flex shrink-0">
                        <AriaLink
                            href={moduleHref}
                            aria-label={railModule.label}
                            className={`flex rounded-[6px] p-1 text-neutral-400 transition duration-100 ease-linear hover:text-neutral-600 ${crumbFocus}`}
                        >
                            {/* weight 2 at 20px = the design's 1.67px stroke */}
                            <ModuleIcon size={20} />
                        </AriaLink>
                    </li>
                )}
                {shown.map((crumb, i) => {
                    const isCurrent = i === shown.length - 1;
                    return (
                        <Fragment key={crumb === "ellipsis" ? "ellipsis" : `${crumb.label}-${i}`}>
                            {(railModule || i > 0) && <Chevron />}
                            <li className="flex shrink-0">
                                {crumb === "ellipsis" ? (
                                    <AriaButton
                                        onPress={() => setExpanded(true)}
                                        aria-label={`Show ${all.length - 2} more`}
                                        className={`cursor-pointer rounded-[6px] px-2 py-1 text-sm font-semibold text-neutral-500 transition duration-100 ease-linear hover:text-neutral-700 ${crumbFocus}`}
                                    >
                                        …
                                    </AriaButton>
                                ) : isCurrent ? (
                                    <span
                                        aria-current="page"
                                        className="rounded-[6px] px-2 py-1 text-sm font-medium tracking-[-0.28px] whitespace-nowrap text-graphite-700 [font-feature-settings:'ss01','liga'_0]"
                                    >
                                        {crumb.label}
                                    </span>
                                ) : crumb.href ? (
                                    <AriaLink
                                        href={crumb.href}
                                        className={`rounded-[6px] px-2 py-1 text-sm whitespace-nowrap text-neutral-400 transition duration-100 ease-linear hover:text-neutral-600 ${crumbFocus}`}
                                    >
                                        {crumb.label}
                                    </AriaLink>
                                ) : (
                                    <span className="px-2 py-1 text-sm whitespace-nowrap text-neutral-400">{crumb.label}</span>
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
 * Top of every page body: the page title (with room for actions on the right), and breadcrumbs
 * above it on sub-pages only.
 *
 * Pages reached straight from the rail or drawer (Outlets, Settings, …) show just the title: the rail
 * and drawer already say where you are. Sub-pages you click into from them (e.g. an outlet's detail
 * page) pass their parents in `trail`, and the breadcrumbs appear: module icon › parents › this page.
 *
 * @param title    the current page: the page's h1 (and the breadcrumbs' last step on sub-pages)
 * @param trail    this page's parents below the module, for sub-pages
 *                 (e.g. [{ label: "Outlets", href: "/customers/outlets" }] above "Lekki Mart")
 * @param actions  buttons for the title row's right-hand side, e.g. "Add outlet"
 */
export const PageHeader = ({ title, trail = [], actions }: { title: string; trail?: Crumb[]; actions?: ReactNode }) => {
    const isSubPage = trail.length > 0;

    return (
        // Figma "Page header": 32px side padding, 16px between the breadcrumbs and the title row.
        <div className="flex flex-col gap-4 px-8 pt-6">
            {isSubPage && <Breadcrumbs crumbs={trail} current={title} />}
            {/* Title row wraps actions below the title when space runs out (20px row gap, 16px column gap). */}
            <div className="flex flex-wrap items-start gap-x-4 gap-y-5">
                <h1 className="min-w-80 flex-1 text-xl/7 font-semibold tracking-[-0.4px] text-neutral-900">{title}</h1>
                {actions && <div className="flex shrink-0 items-center gap-3">{actions}</div>}
            </div>
        </div>
    );
};
