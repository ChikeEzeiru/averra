"use client";

import { useState } from "react";
import { Button as AriaButton, Dialog, Heading, Modal, ModalOverlay } from "react-aria-components";
import { FormError } from "@/components/application/auth/auth-ui";
import { appDangerButton, appGhostButton } from "@/components/application/buttons";
import { apiPost } from "@/lib/api";
import { cx } from "@/utils/cx";
import type { TeamMember } from "./types";

type Props = {
    /** Who to reset; null when the dialog is closed. */
    member: TeamMember | null;
    onClose: () => void;
    onReset: (member: TeamMember) => void;
};

/** Averra admins only: clears a teammate's two-step sign-in when they've lost both their phone and their backup codes. */
export const ResetTwoStepDialog = ({ member, onClose, onReset }: Props) => (
    <ModalOverlay
        isOpen={!!member}
        onOpenChange={(open) => !open && onClose()}
        isDismissable
        className={cx(
            "fixed inset-0 z-50 flex items-start justify-center bg-neutral-900/20 px-4 pt-[12vh]",
            "entering:animate-in entering:fade-in entering:duration-150 exiting:animate-out exiting:fade-out exiting:duration-100 motion-reduce:animate-none",
        )}
    >
        <Modal
            className={cx(
                "w-full max-w-[440px] rounded-[6px] bg-white shadow-xl ring-1 ring-neutral-200",
                "entering:animate-in entering:zoom-in-[0.98] entering:duration-150 exiting:animate-out exiting:zoom-out-[0.98] exiting:duration-100 motion-reduce:animate-none",
            )}
        >
            <Dialog role="alertdialog" className="outline-none">
                {({ close }) => member && <ResetForm member={member} close={close} onReset={onReset} />}
            </Dialog>
        </Modal>
    </ModalOverlay>
);

const ResetForm = ({ member, close, onReset }: { member: TeamMember; close: () => void; onReset: (member: TeamMember) => void }) => {
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const reset = async () => {
        if (pending) return;
        setPending(true);
        setError(null);
        const result = await apiPost("/api/two-step/reset", { userId: member.id });
        setPending(false);
        if (!result.ok) return setError(result.error.message);
        close();
        onReset(member);
    };

    return (
        <div className="flex flex-col gap-6 p-6">
            <div className="flex flex-col gap-2">
                <Heading slot="title" className="text-base/6 font-semibold wrap-anywhere text-neutral-950">
                    Reset {member.name}&rsquo;s two-step sign-in?
                </Heading>
                <p className="text-sm text-neutral-600">
                    They&rsquo;ll be logged out everywhere, and their authenticator and backup codes will stop working. They&rsquo;ll set it up again the next
                    time they log in.
                </p>
                <p className="text-sm text-neutral-600">
                    Call them first to check it&rsquo;s really them asking. Until they set it up again, their password is enough to get in.
                </p>
            </div>
            <div className="flex flex-col gap-3">
                <FormError message={error} />
                <div className="flex justify-end gap-3">
                    <AriaButton onPress={close} className={appGhostButton}>
                        Cancel
                    </AriaButton>
                    <AriaButton onPress={reset} isPending={pending} className={appDangerButton}>
                        {pending ? "Resetting…" : "Reset"}
                    </AriaButton>
                </div>
            </div>
        </div>
    );
};
