"use client";

import { usePathname } from "next/navigation";
import { Button as AriaButton, Link as AriaLink } from "react-aria-components";
import { Tooltip } from "@/components/base/tooltip/tooltip";
import { SidebarLeftIcon } from "@/components/icons";
import { cx } from "@/utils/cx";
import { sectionByHref, sectionForPath, type SidebarSection } from "./sidebar-sections";
import { useSidebar } from "./sidebar-state";

export const DRAWER_ID = "context-drawer";

/**
 * The drawer's contents (Figma "Context Drawer", nodes 122:3579 …): section title with the
 * collapse / keep-open button, a 1px divider, and the section's items as links.
 *
 * Figma: 240 wide, 12px side / 8px vertical padding, 12px gaps; title row 48px tall (8px padding),
 * 14/20 semibold; items 8px apart, each 8px × 10px padding, 2px radius, 18px icon + 8px gap,
 * 14/20, −0.28px tracking, ligatures off.
 */
const DrawerPanel = ({ section, mode }: { section: SidebarSection; mode: "inline" | "preview" }) => {
    const pathname = usePathname();
    const { collapsed, setCollapsed, closePreview } = useSidebar();
    const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
    const shortcut = isMac ? "⌘\\" : "Ctrl+\\";

    return (
        <>
            <div className="flex h-12 shrink-0 items-center justify-between gap-5 p-2">
                <h2 className="text-sm font-semibold whitespace-nowrap text-neutral-900">{section.title}</h2>
                <Tooltip title={`${collapsed ? "Keep sidebar open" : "Collapse sidebar"} (${shortcut})`} placement="bottom">
                    <AriaButton
                        aria-label={collapsed ? "Keep sidebar open" : "Collapse sidebar"}
                        aria-expanded={!collapsed}
                        aria-controls={DRAWER_ID}
                        aria-keyshortcuts={isMac ? "Meta+\\" : "Control+\\"}
                        onPress={() => setCollapsed(!collapsed)}
                        className="-my-1 -mr-1 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-xs text-fg-tertiary outline-focus-ring transition duration-100 ease-linear hover:bg-neutral-100 hover:text-fg-secondary focus-visible:outline-2"
                    >
                        <SidebarLeftIcon size={18} />
                    </AriaButton>
                </Tooltip>
            </div>

            {/* Zero-height in the layout (as in Figma); the 1px line draws just above its slot. */}
            <div className="relative h-0 w-full shrink-0" aria-hidden>
                <img src="/ui/drawer-divider.svg" alt="" width={216} height={1} className="absolute inset-[-1px_0_0_0] block h-px w-full max-w-none" />
            </div>

            <ul className="flex w-full flex-col gap-2 py-0.5">
                {section.items.map((item) => {
                    const isCurrent = pathname === item.href;
                    return (
                        <li key={item.href}>
                            <AriaLink
                                href={item.href}
                                aria-current={isCurrent ? "page" : undefined}
                                // A preview is a peek: picking an item closes it.
                                onPress={mode === "preview" ? closePreview : undefined}
                                className={cx(
                                    "flex w-full items-center gap-2 overflow-clip rounded-xs px-2 py-2.5 outline-focus-ring transition duration-100 ease-linear",
                                    "hover:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-2",
                                    // Selected item: same fill + 1px inset border as the active rail tab
                                    "current:bg-neutral-100 current:ring-1 current:ring-neutral-200 current:ring-inset",
                                )}
                            >
                                <img src="/ui/placeholder-icon.svg" alt="" width={18} height={18} className="size-[18px] shrink-0" />
                                <span
                                    className={cx(
                                        "text-sm tracking-[-0.28px] whitespace-nowrap [font-feature-settings:'ss01','liga'_0]",
                                        isCurrent ? "text-neutral-900" : "text-neutral-800",
                                    )}
                                >
                                    {item.label}
                                </span>
                            </AriaLink>
                        </li>
                    );
                })}
            </ul>
        </>
    );
};

/**
 * Expanded sidebar beside the icon rail.
 * - Open (default): the current section's drawer sits inline, taking 240px.
 * - Collapsed: nothing inline; hovering a rail tab previews that section's drawer over the page.
 * Sections without a drawer (Settings, Notifications, …) show nothing either way.
 */
export const ContextDrawer = () => {
    const pathname = usePathname();
    const { collapsed, preview, keepPreview, hidePreview } = useSidebar();
    const current = sectionForPath(pathname);

    if (!collapsed) {
        if (!current) return null;
        return (
            <nav id={DRAWER_ID} aria-label={current.title} className="flex h-dvh w-60 shrink-0 flex-col gap-3 overflow-clip px-3 py-2">
                <DrawerPanel section={current} mode="inline" />
            </nav>
        );
    }

    const previewed = preview ? sectionByHref(preview) : null;
    if (!previewed) return null;
    return (
        <nav
            id={DRAWER_ID}
            aria-label={previewed.title}
            onMouseEnter={keepPreview}
            onMouseLeave={hidePreview}
            className="fixed inset-y-0 left-16 z-40 flex w-60 flex-col gap-3 overflow-clip bg-neutral-50 px-3 py-2 shadow-lg ring-1 ring-neutral-200"
        >
            <DrawerPanel section={previewed} mode="preview" />
        </nav>
    );
};
