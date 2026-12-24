"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Button as AriaButton, Dialog, Heading, Modal, ModalOverlay } from "react-aria-components";
import { appGhostButton, appPrimaryButton } from "@/components/application/buttons";
import type { Account } from "@/lib/session";
import { cx } from "@/utils/cx";
import { ACCESS_HREF, accessStatusFor } from "./sandbox-banner";
import type { AccessStatus } from "./sandbox-banner";

const noSubscribe = () => () => {};

/** Per person, so another admin on the same browser still gets their own welcome. */
const seenKey = (userId: string) => `averra:welcome-seen:${userId}`;

/** The Verification row's badge, from where the workspace's request stands. */
const VERIFICATION: Record<AccessStatus, { label: string; tone: "neutral" | "warning" | "info" | "danger" }> = {
    not_requested: { label: "Not started", tone: "neutral" },
    under_review: { label: "Awaiting review", tone: "warning" },
    needs_info: { label: "Details needed", tone: "info" },
    rejected: { label: "Not approved", tone: "danger" },
};

const BADGE_TONES = {
    neutral: "border-neutral-200 bg-neutral-50 text-neutral-700",
    warning: "border-warning-200 bg-warning-50 text-warning-700",
    info: "border-info-200 bg-info-50 text-info-700",
    danger: "border-danger-200 bg-danger-50 text-danger-700",
} as const;

/**
 * Figma "First time user (unverified) modal" (261:15826), on the dashboard the first time a sandbox
 * workspace's admin opens it. The steps show what's still to come: verification (from the full-access
 * request), then the 30-day free access and full access. Verification is always the current step here,
 * because an approved workspace leaves the sandbox and never sees this.
 * Shown once per person; either button closes it for good.
 */
export const WelcomeModal = ({ account }: { account: Account }) => {
    const show = account.workspace.mode === "sandbox" && account.user.role === "admin";
    // Read after hydration (the server can't see localStorage, so it renders the modal closed)
    const seen = useSyncExternalStore(
        noSubscribe,
        () => window.localStorage.getItem(seenKey(account.user.id)) !== null,
        () => true,
    );
    const [dismissed, setDismissed] = useState(false);
    const open = show && !seen && !dismissed;

    const dismiss = () => {
        window.localStorage.setItem(seenKey(account.user.id), "1");
        setDismissed(true);
    };

    const status = accessStatusFor(account.workspace.access);
    const verification = VERIFICATION[status];

    return (
        <ModalOverlay
            isOpen={open}
            onOpenChange={(next) => !next && dismiss()}
            isDismissable
            className={cx(
                // A light dim behind, like Linear's modals
                "fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/20 px-4",
                "entering:animate-in entering:fade-in entering:duration-200 exiting:animate-out exiting:fade-out exiting:duration-150 motion-reduce:animate-none",
            )}
        >
            <Modal
                className={cx(
                    "w-full max-w-[720px] rounded-xs border border-black/10 bg-white shadow-[0_2px_6px_rgb(0_0_0/0.13)]",
                    "entering:animate-in entering:zoom-in-[0.98] entering:duration-200 entering:ease-out exiting:animate-out exiting:zoom-out-[0.98] exiting:duration-150 motion-reduce:animate-none",
                )}
            >
                <Dialog className="flex flex-col gap-8 px-5 py-6 outline-none">
                    <div className="flex flex-col gap-3">
                        <Heading slot="title" className="text-base/6 font-medium text-neutral-900">
                            Welcome to your workspace!
                        </Heading>
                        <div className="flex flex-col gap-6 text-sm text-neutral-600">
                            <p>
                                {status === "not_requested"
                                    ? "Verification confirms that the company exists and that you’re authorised to administer its Averra workspace. Send your company’s RC/CAC number to start it; you’ll be notified by email when it’s complete."
                                    : "We’ve received your company details. Verification confirms that the company exists and that you’re authorised to administer its Averra workspace. You’ll be notified by email when it’s complete."}
                            </p>
                            <ol className="flex flex-col gap-3">
                                <Step current label="Verification">
                                    <span className={cx("rounded-xs border px-2 py-0.5 text-xs font-medium", BADGE_TONES[verification.tone])}>
                                        {verification.label}
                                    </span>
                                    {status !== "under_review" && (
                                        <Link
                                            href={ACCESS_HREF}
                                            onClick={dismiss}
                                            className="text-xs font-medium text-neutral-900 underline underline-offset-2"
                                        >
                                            {status === "not_requested" ? "Start verification" : "View request"}
                                        </Link>
                                    )}
                                </Step>
                                <Step label="30-day free access" />
                                <Step label="Full-Access" />
                            </ol>
                            <p>In the meantime, you can take a quick tour to get familiar with your workspace.</p>
                        </div>
                    </div>
                    <div className="flex gap-4">
                        {/* No tour yet: Begin Tour closes the welcome until the demo dashboard and its tour are built */}
                        <AriaButton onPress={dismiss} className={appPrimaryButton} autoFocus>
                            Begin Tour
                        </AriaButton>
                        <AriaButton onPress={dismiss} className={appGhostButton}>
                            Cancel
                        </AriaButton>
                    </div>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
};

/** One step: a dot joined to the next step's by a line, the label, and any badge or link after it. */
const Step = ({ current = false, label, children }: { current?: boolean; label: string; children?: React.ReactNode }) => (
    <li
        aria-current={current ? "step" : undefined}
        className={cx(
            "relative flex items-center gap-2",
            // From this dot's centre down to the next one's; the 12px is the list's gap
            "not-last:before:absolute not-last:before:top-1/2 not-last:before:left-2 not-last:before:h-[calc(100%+12px)] not-last:before:w-px not-last:before:-translate-x-1/2 not-last:before:bg-neutral-200",
        )}
    >
        <span aria-hidden className="relative flex size-4 shrink-0 items-center justify-center">
            <span className={cx("size-2 rounded-full bg-white", current ? "border-2 border-neutral-900" : "border border-neutral-300")} />
        </span>
        <span className="text-neutral-700">{label}</span>
        {children}
    </li>
);
