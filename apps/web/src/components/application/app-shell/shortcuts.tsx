"use client";

import { createContext, useContext, useEffect, useRef, useSyncExternalStore } from "react";
import type { RefObject } from "react";
import type { ReactNode } from "react";
import { type Platform, platformFromNavigator } from "./platform";

/**
 * App-wide keyboard shortcuts, per platform:
 *
 *   Shortcut        Mac     Windows / Linux
 *   Search          ⌘K      Ctrl+K
 *   Toggle drawer   ⌘\      Ctrl+\
 *
 * Each platform listens for its own modifier only: on a Mac, Ctrl+K is a text-editing key
 * (delete to end of line) and must keep working in fields; on Windows, the Windows key belongs
 * to the system.
 *
 * How the app knows which is which: the server layout reads the request's platform hint /
 * User-Agent (see platform.ts) and passes it in, so labels are right on first paint. After
 * hydration the browser's own report takes over, in case the two disagree.
 */

const PlatformContext = createContext<Platform>("other");

const subscribe = () => () => {};

export const PlatformProvider = ({ initialPlatform, children }: { initialPlatform: Platform; children: ReactNode }) => {
    const platform = useSyncExternalStore(subscribe, platformFromNavigator, () => initialPlatform);
    return <PlatformContext.Provider value={platform}>{children}</PlatformContext.Provider>;
};

export const usePlatform = () => useContext(PlatformContext);

/** Key labels and ARIA strings for a shortcut "Mod + key". */
export const useShortcutLabel = (key: string) => {
    const mac = usePlatform() === "mac";
    return {
        /** For tooltips, e.g. "⌘\" or "Ctrl+\" */
        text: mac ? `⌘${key}` : `Ctrl+${key}`,
        /** Separate keycaps for a <kbd>, e.g. ["⌘", "K"] or ["Ctrl", "K"] */
        keys: [mac ? "⌘" : "Ctrl", key],
        /** For aria-keyshortcuts, e.g. "Meta+K" or "Control+K" */
        aria: `${mac ? "Meta" : "Control"}+${key}`,
    };
};

/**
 * Run `handler` when the platform's modifier + `key` is pressed, anywhere in the app.
 * `code` is the physical key (e.g. "KeyK", "Backslash") so non-US layouts still match.
 */
export const useShortcut = (key: string, code: string, handler: () => void) => {
    const mac = usePlatform() === "mac";
    const latest = useRef(handler);
    useEffect(() => {
        latest.current = handler;
    });
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.isComposing || e.repeat) return;
            const mod = mac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
            if (!mod || e.altKey || e.shiftKey) return;
            if (e.key.toLowerCase() !== key.toLowerCase() && e.code !== code) return;
            e.preventDefault();
            latest.current();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [mac, key, code]);
};

/**
 * Announce a shortcut on an element (e.g. "Meta+K"). React Aria's Button drops `aria-keyshortcuts`,
 * so it's set on the DOM node directly.
 */
export const useAriaKeyshortcuts = (ref: RefObject<HTMLElement | null>, value: string) => {
    useEffect(() => {
        ref.current?.setAttribute("aria-keyshortcuts", value);
    }, [ref, value]);
};
