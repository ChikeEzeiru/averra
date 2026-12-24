"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Button as AriaButton, Dialog, Heading, Modal, ModalOverlay } from "react-aria-components";
import { allowsPersonalEmail, ROLE_LABELS } from "@averra/api/rules";
import type { Role } from "@averra/api/rules";
import { CloseIcon, MailIcon, UserIcon } from "@/components/icons";
import { AuthField, FormError } from "@/components/application/auth/auth-ui";
import { appGhostButton, appPrimaryButton } from "@/components/application/buttons";
import { useValidatedFields } from "@/components/application/auth/use-validated-fields";
import { MESSAGES, validateInviteEmail, validateName } from "@/components/application/auth/validation";
import { apiPost } from "@/lib/api";
import { cx } from "@/utils/cx";

type Props = {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    /** Roles the admin may give. Before approval, only Admin. */
    roles: Role[];
    sandbox: boolean;
    onInvited: (email: string) => void;
};

/** Name, email (a work one, except for sales reps) and role. Sends the invite email; the person picks their own username and password. */
export const InviteDialog = ({ isOpen, onOpenChange, roles, sandbox, onInvited }: Props) => (
    <ModalOverlay
        isOpen={isOpen}
        onOpenChange={onOpenChange}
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
            <Dialog className="outline-none">{({ close }) => <InviteForm roles={roles} sandbox={sandbox} close={close} onInvited={onInvited} />}</Dialog>
        </Modal>
    </ModalOverlay>
);

const InviteForm = ({ roles, sandbox, close, onInvited }: { roles: Role[]; sandbox: boolean; close: () => void; onInvited: (email: string) => void }) => {
    const [role, setRole] = useState<Role>(roles[0] ?? "admin");
    const { values, field, validateAll, showError, setError } = useValidatedFields({
        name: validateName,
        email: (value: string) => validateInviteEmail(value, role),
    });
    const [pending, setPending] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const emailField = field("email");

    /** The role comes after the email, so picking Sales rep clears a "personal email" error already showing. */
    const chooseRole = (next: Role) => {
        setRole(next);
        if (allowsPersonalEmail(next) && emailField.error === MESSAGES.inviteEmailPersonal) setError("email", null);
    };

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFormError(null);
        if (pending || !validateAll()) return;
        setPending(true);
        const result = await apiPost("/api/invites", { ...values, role });
        setPending(false);
        if (result.ok) {
            onInvited(values.email.trim().toLowerCase());
            close();
            return;
        }
        const { field: key, message } = result.error;
        if (key === "name" || key === "email") showError(key, message);
        else setFormError(message);
    };

    return (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6 p-6">
            <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1">
                    <Heading slot="title" className="text-base/6 font-semibold text-neutral-950">
                        {sandbox ? "Invite an admin" : "Invite someone"}
                    </Heading>
                    <p className="text-sm text-neutral-600">
                        {sandbox
                            ? "Until Averra approves your workspace, you can add one other admin to explore it with you."
                            : "They'll get an email to choose their username and password."}
                    </p>
                </div>
                <AriaButton
                    slot="close"
                    aria-label="Close"
                    className="-mt-1 -mr-2 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-xs text-neutral-500 outline-focus-ring hover:bg-neutral-100 hover:text-neutral-800 focus-visible:outline-2"
                >
                    <CloseIcon size={16} weight={1.5} />
                </AriaButton>
            </div>

            <div className="flex flex-col gap-4">
                <AuthField
                    label="Full name"
                    name="name"
                    placeholder="e.g. Tunde Bello"
                    icon={UserIcon}
                    isRequired
                    autoFocus
                    autoComplete="off"
                    {...field("name")}
                />
                <AuthField
                    label={allowsPersonalEmail(role) ? "Email" : "Work email"}
                    name="email"
                    type="email"
                    placeholder="e.g. tunde@company.com"
                    icon={MailIcon}
                    isRequired
                    autoComplete="off"
                    {...emailField}
                />
                <fieldset className="flex flex-col gap-1">
                    <legend className="mb-1 text-xs text-neutral-800">Role</legend>
                    {roles.length === 1 ? (
                        <p className="text-sm text-neutral-900">
                            {ROLE_LABELS[roles[0]!]}
                            {sandbox && <span className="text-neutral-500"> · other roles open up once your workspace is approved</span>}
                        </p>
                    ) : (
                        <div className="flex flex-wrap gap-2">
                            {roles.map((r) => (
                                <label
                                    key={r}
                                    className={cx(
                                        "cursor-pointer rounded-xs px-3 py-1.5 text-sm ring-1 ring-inset has-focus-visible:outline-2 has-focus-visible:outline-focus-ring",
                                        role === r
                                            ? "bg-neutral-900 text-white ring-neutral-900"
                                            : "bg-white text-neutral-800 ring-neutral-200 hover:bg-neutral-50",
                                    )}
                                >
                                    <input type="radio" name="role" value={r} checked={role === r} onChange={() => chooseRole(r)} className="sr-only" />
                                    {ROLE_LABELS[r]}
                                </label>
                            ))}
                        </div>
                    )}
                </fieldset>
            </div>

            <div className="flex flex-col gap-3">
                <FormError message={formError} />
                <div className="flex justify-end gap-3">
                    <AriaButton onPress={close} className={appGhostButton}>
                        Cancel
                    </AriaButton>
                    <AriaButton type="submit" isPending={pending} className={appPrimaryButton}>
                        {pending ? "Sending…" : "Send invite"}
                    </AriaButton>
                </div>
            </div>
        </form>
    );
};
