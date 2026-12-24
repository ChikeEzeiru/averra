"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LAST_ITEMS_COOKIE, type LastItems, sectionLanding, serializeLastItems, serializeSidebarChoice, SIDEBAR_COOKIE } from "./sidebar-cookie";
import { isItemOf, sectionForPath, sectionsFor } from "./sidebar-sections";
import type { SidebarSection } from "./sidebar-sections";
import { useShortcut } from "./shortcuts";

/** With no saved choice, windows narrower than this start collapsed. */
const NARROW_BREAKPOINT = 1200;
/** Hover this long on a rail tab before its drawer previews (so sweeping past tabs doesn't flicker). */
const PREVIEW_OPEN_DELAY = 120;
/** Grace period for moving the pointer from the rail onto the preview. */
const PREVIEW_CLOSE_DELAY = 200;

type SidebarState = {
    /** The sections this workspace sees (without distributor pages when it doesn't use them). */
    sections: SidebarSection[];
    collapsed: boolean;
    setCollapsed: (collapsed: boolean) => void;
    toggle: () => void;
    /** href of the section previewed while collapsed, or null. */
    preview: string | null;
    showPreview: (sectionHref: string) => void;
    hidePreview: () => void;
    keepPreview: () => void;
    closePreview: () => void;
    /** Where a section's rail tab goes: the last item visited there, else its first item. */
    landingFor: (sectionHref: string) => string;
};

/** Tiny external store for the last item per section (kept outside React state so it's lint- and SSR-safe). */
const createLastItemsStore = (initial: LastItems, userId: string) => {
    let items = initial;
    const listeners = new Set<() => void>();
    return {
        get: () => items,
        subscribe: (fn: () => void) => {
            listeners.add(fn);
            return () => listeners.delete(fn);
        },
        remember: (sectionHref: string, itemHref: string) => {
            if (items[sectionHref] === itemHref) return;
            items = { ...items, [sectionHref]: itemHref };
            document.cookie = `${LAST_ITEMS_COOKIE}=${serializeLastItems(items, userId)}; path=/; max-age=31536000; samesite=lax`;
            listeners.forEach((fn) => fn());
        },
    };
};

const SidebarContext = createContext<SidebarState | null>(null);

export const useSidebar = () => {
    const ctx = useContext(SidebarContext);
    if (!ctx) throw new Error("useSidebar must be used inside <SidebarProvider>");
    return ctx;
};

/**
 * @param initialCollapsed the saved choice from the cookie, or null when the person hasn't chosen yet
 */
const NARROW_QUERY = `(max-width: ${NARROW_BREAKPOINT - 0.02}px)`;
const subscribeNarrow = (onChange: () => void) => {
    const mq = window.matchMedia(NARROW_QUERY);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
};

export const SidebarProvider = ({
    initialCollapsed,
    initialLastItems,
    userId,
    distributorsEnabled,
    children,
}: {
    initialCollapsed: boolean | null;
    initialLastItems: LastItems;
    /** Whose choice and history these are; saved with them so they never carry over to another person. */
    userId: string;
    distributorsEnabled: boolean;
    children: ReactNode;
}) => {
    const sections = sectionsFor(distributorsEnabled);
    // The person's saved choice (null until they make one). Without one, the window width decides.
    const [choice, setChoice] = useState<boolean | null>(initialCollapsed);
    const isNarrow = useSyncExternalStore(
        subscribeNarrow,
        () => window.matchMedia(NARROW_QUERY).matches,
        () => false,
    );
    const collapsed = choice ?? isNarrow;
    const [preview, setPreview] = useState<string | null>(null);
    const openTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

    const clearTimers = () => {
        clearTimeout(openTimer.current);
        clearTimeout(closeTimer.current);
    };

    const setCollapsed = useCallback((next: boolean) => {
        clearTimers();
        setPreview(null);
        setChoice(next);
        document.cookie = `${SIDEBAR_COOKIE}=${serializeSidebarChoice(next, userId)}; path=/; max-age=31536000; samesite=lax`;
    }, [userId]);

    const toggle = useCallback(() => setCollapsed(!collapsed), [setCollapsed, collapsed]);

    // ⌘\ (Mac) or Ctrl+\ (Windows / Linux) toggles the drawer from anywhere.
    useShortcut("\\", "Backslash", toggle);

    useEffect(() => clearTimers, []);

    // Remember the item page the person is on, per section.
    const [lastItemsStore] = useState(() => createLastItemsStore(initialLastItems, userId));
    const lastItems = useSyncExternalStore(lastItemsStore.subscribe, lastItemsStore.get, lastItemsStore.get);
    const pathname = usePathname();
    useEffect(() => {
        const section = sectionForPath(pathname, sections);
        if (section && isItemOf(section, pathname)) lastItemsStore.remember(section.href, pathname);
    }, [pathname, lastItemsStore, sections]);

    const value = useMemo<SidebarState>(
        () => ({
            sections,
            collapsed,
            setCollapsed,
            toggle,
            preview,
            showPreview: (href) => {
                clearTimers();
                // Switching between tabs while a preview is showing swaps it at once.
                if (preview) setPreview(href);
                else openTimer.current = setTimeout(() => setPreview(href), PREVIEW_OPEN_DELAY);
            },
            hidePreview: () => {
                clearTimeout(openTimer.current);
                closeTimer.current = setTimeout(() => setPreview(null), PREVIEW_CLOSE_DELAY);
            },
            keepPreview: () => clearTimeout(closeTimer.current),
            closePreview: () => {
                clearTimers();
                setPreview(null);
            },
            landingFor: (sectionHref) => sectionLanding(sectionHref, lastItems, sections),
        }),
        [sections, collapsed, setCollapsed, toggle, preview, lastItems],
    );

    return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
};
