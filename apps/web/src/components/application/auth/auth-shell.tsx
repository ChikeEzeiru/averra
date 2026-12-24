"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import type { CSSProperties, ReactNode, TransitionEvent } from "react";
import { AverraLogo } from "@/components/foundations/averra-logo";
import { AverraLogomark } from "@/components/foundations/averra-logomark";
import { cx } from "@/utils/cx";
import { ARRIVE_COOKIE } from "./arrival";
import { LogoWireframe } from "./logo-wireframe";

/**
 * The auth → app hand-off (tried out first in /prototype/login-transition, modelled on Linear's).
 * The shell already has the app's frame, so only one edge has to move:
 *
 * 1. leaving   The form and the quote fade out (150ms).
 * 2. morphing  The white panel's left edge slides from the form column (520px) to where the app's page
 *              panel starts (64px rail + 240px drawer), its 12px inset tightens to the app's 8px, and the
 *              grey turns the app's neutral-50 (500ms, strong ease-in-out).
 * 3. The app opens; it fades its rail, drawer and page content in where they live (see ARRIVE_COOKIE).
 *
 * Narrow screens (no panel) and reduced motion skip the morph and just open the app.
 */

const EASE_IN_OUT = "cubic-bezier(0.77, 0, 0.175, 1)";
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const LEAVE_MS = 150;
const MORPH_MS = 500;

/** Form column width; the app's rail + drawer; the panel's inset before and after. */
const FORM_WIDTH = 520;
const APP_SIDEBAR = 64 + 240;
const AUTH_INSET = 12;
const APP_INSET = 8;

type Phase = "idle" | "leaving" | "morphing";

const AuthTransitionContext = createContext<(href: string) => void>(() => {});

/** For the auth forms: open the app at `href` with the hand-off animation. */
export const useEnterApp = () => useContext(AuthTransitionContext);

export const AuthShell = ({ children }: { children: ReactNode }) => {
    const router = useRouter();
    const [phase, setPhase] = useState<Phase>("idle");

    // Where to go once the morph has finished; set while a hand-off is under way.
    const target = useRef<string | null>(null);

    // One fresh request: the app's pages are dynamic, so this already renders signed-in.
    // (A refresh on top would render it twice, and the second time without the arrival fade.)
    const open = useCallback(() => {
        const href = target.current;
        if (!href) return;
        target.current = null;
        router.replace(href);
    }, [router]);

    const enterApp = useCallback(
        (href: string) => {
            document.cookie = `${ARRIVE_COOKIE}=1; path=/; max-age=10; samesite=lax`;
            target.current = href;
            const split = window.matchMedia("(min-width: 1000px)").matches;
            const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            if (!split || reduced) return open();
            router.prefetch(href);
            setPhase("leaving");
            setTimeout(() => setPhase("morphing"), LEAVE_MS);
            // Normally the panel's transitionend opens the app, so a busy main thread can't cut the morph
            // short; this is only the fallback if that event never comes.
            setTimeout(open, LEAVE_MS + MORPH_MS + 1000);
        },
        [router, open],
    );

    const onPanelTransitionEnd = (event: TransitionEvent<HTMLElement>) => {
        if (phase === "morphing" && event.target === event.currentTarget && event.propertyName === "left") open();
    };

    const morphing = phase === "morphing";
    const fadeOut: CSSProperties = { transition: `opacity ${LEAVE_MS}ms ${EASE_OUT}` };
    const panel: CSSProperties = {
        left: morphing ? APP_SIDEBAR : FORM_WIDTH,
        top: morphing ? APP_INSET : AUTH_INSET,
        right: morphing ? APP_INSET : AUTH_INSET,
        bottom: morphing ? APP_INSET : AUTH_INSET,
        transition: ["left", "top", "right", "bottom", "border-color"].map((p) => `${p} ${MORPH_MS}ms ${EASE_IN_OUT}`).join(", "),
    };

    return (
        <AuthTransitionContext.Provider value={enterApp}>
            <div
                className={cx("flex min-h-dvh bg-white", morphing ? "split:bg-neutral-50" : "split:bg-neutral-25")}
                style={{ transition: `background-color ${MORPH_MS}ms ${EASE_IN_OUT}` }}
            >
                <main
                    className={cx(
                        "mx-auto flex w-full max-w-[560px] min-w-0 flex-col px-5 pt-6 pb-6 split:mx-0 split:min-h-dvh split:w-[520px] split:max-w-[520px] split:shrink-0 split:px-12 split:pt-14 split:pb-12",
                        phase !== "idle" && "pointer-events-none opacity-0",
                    )}
                    style={fadeOut}
                    inert={phase !== "idle"}
                >
                    {/* Brand row: only on narrow screens, where the panel is hidden */}
                    <header className="flex shrink-0 justify-center pb-8 split:hidden">
                        <AverraLogo />
                    </header>
                    <div className="flex flex-1 flex-col justify-between gap-12">{children}</div>
                </main>

                {/* Figma "Testimonial card with shader bg". Something else will go here later. */}
                <aside
                    className={cx("fixed hidden overflow-clip rounded-xs border bg-white split:block", morphing ? "border-transparent" : "border-neutral-100")}
                    style={panel}
                    onTransitionEnd={onPanelTransitionEnd}
                >
                    {/* Pinned to the panel's starting size, so the quote doesn't reflow while the edge moves */}
                    <div
                        className={cx(
                            "absolute inset-y-0 right-0 flex w-[calc(100vw-520px-24px)] flex-col items-center justify-center gap-8 p-6",
                            phase !== "idle" && "opacity-0",
                        )}
                        style={fadeOut}
                    >
                        <LogoWireframe className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                        <AverraLogomark className="relative size-8" />
                        <figure className="relative flex w-full max-w-[640px] flex-col items-center gap-8 text-center">
                            <blockquote className="font-[family-name:var(--font-newsreader)] text-2xl/8 font-semibold tracking-[-0.48px] text-balance text-neutral-900">
                                &ldquo;The app helps me access accurate data, track the exact locations of sales reps, and monitor the efficiency of their daily
                                sales&rdquo;
                            </blockquote>
                            <figcaption className="flex flex-col items-center gap-1">
                                <span className="text-base/6 font-semibold text-neutral-700">Frederick</span>
                                <span className="text-sm text-neutral-600">Head of Sales, HC Foods</span>
                            </figcaption>
                        </figure>
                    </div>
                </aside>
            </div>
        </AuthTransitionContext.Provider>
    );
};
