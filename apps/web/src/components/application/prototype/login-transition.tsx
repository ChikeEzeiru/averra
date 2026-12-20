"use client";

import { useEffect, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { AuthField, primaryButton } from "@/components/application/auth/auth-ui";
import { LogoWireframe } from "@/components/application/auth/logo-wireframe";
import { SIDEBAR_SECTIONS } from "@/components/application/app-shell/sidebar-sections";
import { AverraLogomark } from "@/components/foundations/averra-logomark";
import { BuildingIcon, LockIcon, MailIcon, UserIcon } from "@/components/icons";
import { cx } from "@/utils/cx";

/**
 * PROTOTYPE (dev only): the login → app hand-off, modelled on Linear's.
 *
 * Shell: Figma "App Login/Signup Shell alt" (256:13632). It already has the app's frame: a full-height
 * grey form column on the left and a white panel inset 8px top/right/bottom, so only one edge has to move.
 *
 * 1. leaving  The form and the testimonial fade out.
 * 2. morphing The white panel's left edge slides from the form column's edge (520px) to the sidebar's
 *             (64px rail + 240px drawer); the grey column becomes the sidebar.
 * 3. app      The app's content fades in where it will live.
 *
 * Nothing here signs anyone in. The real login page is untouched until this feels right.
 */

type Phase = "login" | "leaving" | "morphing" | "app";
type Box = { left: number; top: number; width: number; height: number };

/** Strong ease-in-out for moving on screen; strong ease-out for entering and leaving. */
const EASE_IN_OUT = "cubic-bezier(0.77, 0, 0.175, 1)";
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const LEAVE_MS = 150;
const MORPH_MS = 500;
const ENTER_MS = 200;

/** The app shell's frame (app-shell.tsx): 64px rail + 240px drawer, page panel inset 8px top/right/bottom. */
const SIDEBAR = 64 + 240;
const INSET = 8;
/** The form column's width in the shell (Figma 256:13635). */
const FORM_WIDTH = 520;

const useViewport = () => {
    const [size, setSize] = useState<{ width: number; height: number } | null>(null);
    useEffect(() => {
        const update = () => setSize({ width: window.innerWidth, height: window.innerHeight });
        update();
        window.addEventListener("resize", update);
        return () => window.removeEventListener("resize", update);
    }, []);
    return size;
};

const boxStyle = (box: Box): CSSProperties => ({ left: box.left, top: box.top, width: box.width, height: box.height });

export const LoginTransitionPrototype = () => {
    const viewport = useViewport();
    const [phase, setPhase] = useState<Phase>("login");
    const [slow, setSlow] = useState(false);
    // Read when Log in is pressed: with reduced motion the app simply appears
    const [reduced, setReduced] = useState(false);

    // Slow motion (4×) for judging the feel frame by frame
    const speed = slow ? 4 : 1;
    const ms = (value: number) => value * speed;

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (phase !== "login") return;
        const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        setReduced(prefersReduced);
        if (prefersReduced) return setPhase("app");
        setPhase("leaving");
        setTimeout(() => setPhase("morphing"), ms(LEAVE_MS));
        setTimeout(() => setPhase("app"), ms(LEAVE_MS + MORPH_MS));
    };

    if (!viewport) return null;

    // Where the two panels are before and after
    const login = {
        form: { left: 0, top: 0, width: FORM_WIDTH, height: viewport.height },
        brand: { left: FORM_WIDTH, top: INSET, width: viewport.width - FORM_WIDTH - INSET, height: viewport.height - INSET * 2 },
    };
    const app = {
        sidebar: { left: 0, top: 0, width: SIDEBAR, height: viewport.height },
        page: { left: SIDEBAR, top: INSET, width: viewport.width - SIDEBAR - INSET, height: viewport.height - INSET * 2 },
    };
    const inApp = phase === "morphing" || phase === "app";
    const morph = `left ${ms(MORPH_MS)}ms ${EASE_IN_OUT}, width ${ms(MORPH_MS)}ms ${EASE_IN_OUT}, border-color ${ms(MORPH_MS)}ms ${EASE_IN_OUT}`;
    const fade = (enter: boolean, delay = 0): CSSProperties => ({
        transition: `opacity ${ms(enter ? ENTER_MS : LEAVE_MS)}ms ${EASE_OUT} ${ms(delay)}ms, transform ${ms(ENTER_MS)}ms ${EASE_OUT} ${ms(delay)}ms`,
    });

    return (
        <div className="fixed inset-0 overflow-hidden bg-neutral-50">
            {/* Form column → sidebar */}
            <div className="absolute overflow-hidden" style={{ ...boxStyle(inApp ? app.sidebar : login.form), transition: reduced ? "none" : morph }}>
                {/* Sign-up form (Figma 256:13635): 40px top, 32px sides and bottom; footer pinned to the bottom */}
                <form
                    onSubmit={onSubmit}
                    className={cx(
                        "absolute inset-y-0 left-0 flex w-[520px] flex-col justify-between px-8 pt-10 pb-8",
                        phase !== "login" && "pointer-events-none opacity-0",
                    )}
                    style={fade(false)}
                >
                    <div className="flex flex-col gap-16">
                        <div className="flex flex-col gap-8">
                            <div className="flex flex-col gap-3">
                                <h1 className="text-lg/[26px] font-semibold tracking-[-0.32px] text-black">Create a workspace</h1>
                                <div className="flex flex-col gap-5 text-sm text-neutral-700">
                                    <p>
                                        Averra is the foremost field-force automation tool for companies serious about improving sales and related operations.
                                        Create your company&rsquo;s Averra workspace.
                                    </p>
                                    <p>You can configure your distribution network, products &amp; teams after signing up.</p>
                                </div>
                            </div>
                            <div className="flex flex-col gap-4">
                                <AuthField label="Company name" icon={BuildingIcon} placeholder="e.g. HC Foods" />
                                <AuthField label="Your work email" icon={MailIcon} placeholder="e.g. elsa@workemail.com" />
                                <AuthField label="Your full name" icon={UserIcon} placeholder="e.g. Elsa Gozie" />
                                <AuthField label="Create a password" icon={LockIcon} type="password" placeholder="••••••••••••" />
                            </div>
                        </div>
                        <button type="submit" className={cx(primaryButton, "w-full")}>
                            Continue
                        </button>
                    </div>
                    <div className="flex flex-col gap-4 p-2 text-xs text-neutral-600">
                        <p>
                            By continuing, you confirm that you&rsquo;ve agreed to Averra&rsquo;s <span className="underline">Terms of Service</span> and{" "}
                            <span className="underline">Privacy Policy</span>.
                        </p>
                        <p>Setting up Averra for a company? You&rsquo;ll become its initial workspace administrator.</p>
                        <p className="text-neutral-500">Prototype: no account is created. Press Continue to play the transition.</p>
                    </div>
                </form>

                {/* App sidebar: rail + drawer */}
                <div
                    className={cx("absolute inset-0 flex", phase === "app" ? "opacity-100" : "pointer-events-none translate-y-1 opacity-0")}
                    style={fade(true)}
                >
                    <div className="flex w-16 shrink-0 flex-col items-center gap-4 px-3 py-4">
                        <AverraLogomark className="size-6" />
                        {SIDEBAR_SECTIONS.slice(0, 7).map((s) => (
                            <span key={s.href} className="size-5 rounded-xs bg-neutral-200" />
                        ))}
                    </div>
                    <div className="flex w-60 shrink-0 flex-col gap-1 px-3 py-4">
                        <p className="px-2 pb-2 text-sm font-medium text-neutral-900">Overview</p>
                        {SIDEBAR_SECTIONS[0].items.map((item, i) => (
                            <p key={item.href} className={cx("rounded-xs px-2 py-1.5 text-sm text-neutral-700", i === 0 && "bg-white ring-1 ring-neutral-100")}>
                                {item.label}
                            </p>
                        ))}
                    </div>
                </div>
            </div>

            {/* Brand panel → page panel */}
            <div
                className={cx("absolute overflow-hidden rounded-xs border bg-white", inApp ? "border-transparent" : "border-neutral-100")}
                style={{ ...boxStyle(inApp ? app.page : login.brand), transition: reduced ? "none" : morph }}
            >
                {/* Testimonial (Figma 256:13654), centred in the panel as it was at the start so it doesn't slide */}
                <div
                    className={cx("absolute inset-y-0 flex flex-col items-center justify-center gap-8 p-6", phase !== "login" && "opacity-0")}
                    style={{ ...fade(false), left: 0, width: login.brand.width }}
                >
                    <LogoWireframe className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                    <AverraLogomark className="relative size-8" />
                    <figure className="relative flex w-full flex-col items-center gap-8 text-center">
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

                {/* Page content */}
                <div
                    className={cx(
                        "absolute inset-0 flex flex-col gap-6 px-8 pt-6",
                        phase === "app" ? "opacity-100" : "pointer-events-none translate-y-1 opacity-0",
                    )}
                    style={fade(true, 50)}
                >
                    <h1 className="text-display-xs font-medium text-neutral-900">Commercial overview</h1>
                    <div className="grid grid-cols-3 gap-4">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="h-28 rounded-xs bg-neutral-50 ring-1 ring-neutral-100" />
                        ))}
                    </div>
                    <div className="h-64 rounded-xs bg-neutral-50 ring-1 ring-neutral-100" />
                </div>
            </div>

            {/* Prototype controls (not part of the design) */}
            <div className="fixed bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full bg-neutral-200 p-1 font-[system-ui] text-xs text-neutral-700">
                <button type="button" onClick={() => setPhase("login")} className="rounded-full px-3 py-1 hover:bg-white">
                    Replay
                </button>
                <button type="button" onClick={() => setSlow((s) => !s)} className={cx("rounded-full px-3 py-1", slow ? "bg-white" : "hover:bg-white")}>
                    Slow motion {slow ? "on" : "off"}
                </button>
            </div>
        </div>
    );
};
