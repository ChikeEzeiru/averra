"use client";

import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { Button as AriaButton, Link as AriaLink } from "react-aria-components";
import { Tooltip } from "@/components/base/tooltip/tooltip";
import { ChevronsLeftIcon, SidebarLeftIcon } from "@/components/icons";
import { cx } from "@/utils/cx";
import { sectionByHref, sectionForPath, type SidebarSection } from "./sidebar-sections";
import { useAriaKeyshortcuts, useShortcutLabel } from "./shortcuts";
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
    const shortcut = useShortcutLabel("\\");
    const toggleRef = useRef<HTMLButtonElement>(null);
    useAriaKeyshortcuts(toggleRef, shortcut.aria);

    return (
        <>
            <div className="flex h-12 shrink-0 items-center justify-between gap-5 p-2">
                <h2 className="text-sm font-semibold whitespace-nowrap text-neutral-900">{section.title}</h2>
                <Tooltip title={`${collapsed ? "Keep sidebar open" : "Collapse sidebar"} (${shortcut.text})`} placement="bottom">
                    <AriaButton
                        aria-label={collapsed ? "Keep sidebar open" : "Collapse sidebar"}
                        aria-expanded={!collapsed}
                        aria-controls={DRAWER_ID}
                        ref={toggleRef}
                        onPress={() => setCollapsed(!collapsed)}
                        className="-my-1 -mr-1 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-xs text-fg-tertiary outline-focus-ring transition duration-100 ease-linear hover:bg-neutral-100 hover:text-fg-secondary focus-visible:outline-2"
                    >
                        {/* Collapse tucks the drawer back into the rail (« ); keep-open docks the panel. */}
                        {collapsed ? <SidebarLeftIcon size={18} /> : <ChevronsLeftIcon size={18} />}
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
                                    // Selected item: same as the active rail tab (white with a 1px neutral-100 border, drawn inside)
                                    "current:bg-white current:ring-1 current:ring-neutral-100 current:ring-inset",
                                )}
                            >
                                {item.icon ? (
                                    <item.icon size={18} className={cx("shrink-0", isCurrent ? "text-neutral-900" : "text-neutral-500")} />
                                ) : (
                                    // No icon drawn for this item yet
                                    <img src="/ui/placeholder-icon.svg" alt="" width={18} height={18} className="size-[18px] shrink-0" />
                                )}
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

/** Easing shared by the drawer's motion: quick start, gentle settle (an "emphasized decelerate" curve). */
const EASE = "ease-[cubic-bezier(0.2,0,0,1)]";

/**
 * Expanded sidebar beside the icon rail. Its motion comes from the rail's edge:
 * - Open (default): the current section's drawer sits inline. Opening / collapsing animates its
 *   width between 0 and 240px, so the drawer is revealed out of the rail and the page eases over.
 * - Collapsed: nothing inline; hovering a rail tab unveils that section's drawer over the page,
 *   wiping in from the rail's edge (and back out when it closes).
 * Sections without a drawer (Settings, Notifications, …) show nothing either way.
 * With reduced motion, every change is instant.
 */
export const ContextDrawer = () => {
    const pathname = usePathname();
    const { sections, collapsed, preview, keepPreview, hidePreview } = useSidebar();
    const current = sectionForPath(pathname, sections);
    const previewed = collapsed && preview ? sectionByHref(preview, sections) : null;

    // Keep showing the last section while a drawer animates closed, so it doesn't empty out mid-motion.
    const [lastInline, setLastInline] = useState(current);
    if (current && current !== lastInline) setLastInline(current);
    const [lastPreview, setLastPreview] = useState(previewed);
    if (previewed && previewed !== lastPreview) setLastPreview(previewed);

    // Pinning from the hover preview: the drawer is already on screen, so the inline drawer takes its place
    // at full width at once instead of replaying the open from the rail. `wasPreviewOpen` is the preview's
    // state on the previous render (pinning clears the preview in the same update that un-collapses).
    const [wasPreviewOpen, setWasPreviewOpen] = useState(false);
    const [prevCollapsed, setPrevCollapsed] = useState(collapsed);
    const [snap, setSnap] = useState(false);
    if (collapsed !== prevCollapsed) {
        setPrevCollapsed(collapsed);
        setSnap(!collapsed && wasPreviewOpen);
    }
    if (!!previewed !== wasPreviewOpen) setWasPreviewOpen(!!previewed);

    const inlineOpen = !collapsed && !!current;
    const inlineSection = current ?? lastInline;
    const previewOpen = !!previewed;
    const previewSection = previewed ?? lastPreview;

    return (
        <>
            {/* Inline drawer: width animates 0 ↔ 240px; contents stay 240 wide and are revealed from the rail's edge. */}
            <div
                className={cx(
                    "h-dvh shrink-0 overflow-hidden transition-[width] duration-200 motion-reduce:transition-none",
                    EASE,
                    snap && "transition-none",
                    inlineOpen ? "w-60" : "w-0",
                )}
            >
                {inlineSection && (
                    <nav
                        id={inlineOpen ? DRAWER_ID : undefined}
                        aria-label={inlineSection.title}
                        inert={!inlineOpen}
                        className="flex h-full w-60 flex-col gap-3 overflow-clip px-3 py-2"
                    >
                        <DrawerPanel section={inlineSection} mode="inline" />
                    </nav>
                )}
            </div>

            {/* Preview while collapsed: floats over the page, wiping in from the rail's edge.
                No border on the rail side; a 1px border on the right separates it from the page. No shadow. */}
            {collapsed && previewSection && (
                <nav
                    id={previewOpen ? DRAWER_ID : undefined}
                    aria-label={previewSection.title}
                    inert={!previewOpen}
                    onMouseEnter={keepPreview}
                    onMouseLeave={hidePreview}
                    className={cx(
                        "fixed inset-y-0 left-16 z-40 flex w-60 flex-col gap-3 overflow-clip bg-neutral-50 px-3 py-2",
                        "border-r border-neutral-200",
                        "transition-[clip-path,opacity,translate] motion-reduce:transition-none",
                        EASE,
                        previewOpen
                            ? "pointer-events-auto translate-x-0 opacity-100 duration-200 [clip-path:inset(0)]"
                            : "pointer-events-none -translate-x-2 opacity-0 duration-150 [clip-path:inset(0_100%_0_0)]",
                    )}
                >
                    <DrawerPanel section={previewSection} mode="preview" />
                </nav>
            )}
        </>
    );
};
