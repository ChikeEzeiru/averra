"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LAST_ITEMS_COOKIE, type LastItems, sectionLanding, serializeLastItems, SIDEBAR_COOKIE } from "./sidebar-cookie";
import { isItemOf, sectionForPath } from "./sidebar-sections";

/** With no saved choice, windows narrower than this start collapsed. */
const NARROW_BREAKPOINT = 1200;
/** Hover this long on a rail tab before its drawer previews (so sweeping past tabs doesn't flicker). */
const PREVIEW_OPEN_DELAY = 120;
/** Grace period for moving the pointer from the rail onto the preview. */
const PREVIEW_CLOSE_DELAY = 200;

type SidebarState = {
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
const createLastItemsStore = (initial: LastItems) => {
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
            document.cookie = `${LAST_ITEMS_COOKIE}=${serializeLastItems(items)}; path=/; max-age=31536000; samesite=lax`;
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
    children,
}: {
    initialCollapsed: boolean | null;
    initialLastItems: LastItems;
    children: ReactNode;
}) => {
    // The person's saved choice (null until they make one). Without one, the window width decides.
    const [choice, setChoice] = useState<boolean | null>(initialCollapsed);
    const isNarrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW_QUERY).matches, () => false);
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
        document.cookie = `${SIDEBAR_COOKIE}=${next ? "collapsed" : "open"}; path=/; max-age=31536000; samesite=lax`;
    }, []);

    const toggle = useCallback(() => setCollapsed(!collapsed), [setCollapsed, collapsed]);

    // ⌘\ (Mac) or Ctrl+\ toggles the drawer from anywhere.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            // Match the character or the physical key, so non-US layouts work too.
            if ((e.key === "\\" || e.code === "Backslash") && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) {
                e.preventDefault();
                toggle();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [toggle]);

    useEffect(() => clearTimers, []);

    // Remember the item page the person is on, per section.
    const [lastItemsStore] = useState(() => createLastItemsStore(initialLastItems));
    const lastItems = useSyncExternalStore(lastItemsStore.subscribe, lastItemsStore.get, lastItemsStore.get);
    const pathname = usePathname();
    useEffect(() => {
        const section = sectionForPath(pathname);
        if (section && isItemOf(section, pathname)) lastItemsStore.remember(section.href, pathname);
    }, [pathname, lastItemsStore]);

    const value = useMemo<SidebarState>(
        () => ({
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
            landingFor: (sectionHref) => sectionLanding(sectionHref, lastItems),
        }),
        [collapsed, setCollapsed, toggle, preview, lastItems],
    );

    return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
};
