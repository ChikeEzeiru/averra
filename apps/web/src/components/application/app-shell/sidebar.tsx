"use client";

import { usePathname } from "next/navigation";
import { Link } from "react-aria-components";
import { Tooltip } from "@/components/base/tooltip/tooltip";
import { cx } from "@/utils/cx";
import { RAIL_PRIMARY as primaryNav, RAIL_SECONDARY as secondaryNav, type RailModule as NavItem } from "./rail-modules";
import { matchesRoute, sectionByHref } from "./sidebar-sections";
import { useSidebar } from "./sidebar-state";

// Zero-height in the layout (as in Figma); the 1px line draws just above its slot.
const Divider = () => (
    <div className="relative h-0 w-9 shrink-0" aria-hidden>
        <img src="/brand/sidebar-divider.svg" alt="" width={36} height={1} className="absolute inset-[-1px_0_0_0] block h-px w-9 max-w-none" />
    </div>
);

const NavLink = ({ item, size, isCurrent }: { item: NavItem; size: "sm" | "md"; isCurrent: boolean }) => {
    const Icon = item.icon;
    const { collapsed, showPreview, hidePreview, landingFor } = useSidebar();
    const hasDrawer = !!sectionByHref(item.href);
    // A tab with a drawer opens one of its items: the last one visited there, else the first.
    const href = hasDrawer ? landingFor(item.href) : item.href;
    // While collapsed, hovering a tab that has a drawer previews it (and the preview replaces the tooltip).
    const previews = collapsed && hasDrawer;
    return (
        <Tooltip title={item.label} placement="right" isDisabled={previews}>
            <Link
                href={href}
                onHoverStart={previews ? () => showPreview(item.href) : undefined}
                onHoverEnd={previews ? hidePreview : undefined}
                aria-label={item.label}
                aria-current={isCurrent ? "page" : undefined}
                className={cx(
                    "flex shrink-0 items-center justify-center rounded-xs p-2 text-fg-tertiary outline-focus-ring transition duration-100 ease-linear",
                    "hover:bg-neutral-100 hover:text-fg-secondary focus-visible:outline-2 focus-visible:outline-offset-2",
                    // Active tab: fill neutral-100 with a 1px border one step darker (neutral-200), drawn inside so the size never changes
                    "current:bg-neutral-100 current:text-fg-primary current:ring-1 current:ring-neutral-200 current:ring-inset",
                    size === "sm" ? "size-8" : "size-10",
                )}
            >
                <Icon size={18} className="shrink-0" />
            </Link>
        </Tooltip>
    );
};

export const Sidebar = () => {
    const pathname = usePathname();
    // A tab is current on its own page and on its section's item pages (Overview's live under /overview).
    const isCurrent = (href: string) => {
        const section = sectionByHref(href);
        return matchesRoute(href, pathname) || (!!section && matchesRoute(section.base, pathname));
    };

    return (
        <aside className="sticky top-0 flex h-dvh w-16 shrink-0 flex-col justify-between overflow-clip px-3 py-2">
            <div className="flex w-full flex-col items-center gap-3">
                <div className="flex w-full flex-col items-start overflow-clip px-2 py-3">
                    {/* Figma "Frame 24": Logo II filling a 24px frame (21 × 20 mark) */}
                    <img src="/brand/logo-mark-rail.svg" alt="Averra" width={24} height={24} className="block size-6 shrink-0" />
                </div>
                <Divider />
                <nav aria-label="Primary" className="flex w-full flex-col items-center gap-4 overflow-clip py-1.5">
                    {primaryNav.map((item) => (
                        <NavLink key={item.href} item={item} size="sm" isCurrent={isCurrent(item.href)} />
                    ))}
                </nav>
                <Divider />
            </div>
            <nav aria-label="Secondary" className="flex w-full flex-col items-start gap-2 overflow-clip pb-2">
                {secondaryNav.map((item) => (
                    <NavLink key={item.href} item={item} size="md" isCurrent={isCurrent(item.href)} />
                ))}
            </nav>
        </aside>
    );
};
