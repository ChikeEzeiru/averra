"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { Account } from "@/lib/session";

/** How often to check while the tab is open and visible. A decision takes 24–48 hours, so this is plenty. */
const INTERVAL = 5 * 60 * 1000;
/** Coming back to the tab within this long of the last check doesn't check again. */
const MIN_GAP = 30 * 1000;

/**
 * Keeps the sandbox banner current without a reload. The app layout stays as it was while moving between
 * pages, so this checks the workspace's status when the person returns to the tab and every 5 minutes while
 * it's visible. When the Averra team's decision has changed it, the shell refreshes: the banner moves to the
 * new state, or disappears once the workspace is approved.
 */
export const AccessWatcher = ({ mode, access }: { mode: Account["workspace"]["mode"]; access: Account["workspace"]["access"] }) => {
    const router = useRouter();
    const lastCheck = useRef(0);
    // What the layout is showing now; updated on each render after a refresh.
    const shown = useRef({ mode, access });
    useEffect(() => {
        shown.current = { mode, access };
    }, [mode, access]);

    useEffect(() => {
        const check = async () => {
            if (document.visibilityState !== "visible" || Date.now() - lastCheck.current < MIN_GAP) return;
            lastCheck.current = Date.now();
            const response = await fetch("/api/me", { credentials: "same-origin", cache: "no-store" }).catch(() => null);
            if (!response?.ok) return;
            const account = (await response.json().catch(() => null)) as Account | null;
            if (!account) return;
            const now = { mode: account.workspace.mode, access: account.workspace.access };
            if (now.mode !== shown.current.mode || now.access !== shown.current.access) router.refresh();
        };

        const timer = setInterval(() => void check(), INTERVAL);
        const onVisible = () => void check();
        document.addEventListener("visibilitychange", onVisible);
        window.addEventListener("focus", onVisible);
        return () => {
            clearInterval(timer);
            document.removeEventListener("visibilitychange", onVisible);
            window.removeEventListener("focus", onVisible);
        };
    }, [router]);

    return null;
};
