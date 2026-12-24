"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Button as AriaButton, Dialog, Heading, Modal, ModalOverlay } from "react-aria-components";
import { appGhostButton, appPrimaryButton } from "@/components/application/buttons";
import { MailIcon, UserIcon } from "@/components/icons";
import { apiPost } from "@/lib/api";
import { cx } from "@/utils/cx";
import { AuthField, FormError } from "./auth-ui";
import { useValidatedFields } from "./use-validated-fields";
import { validateName, validateWorkEmail } from "./validation";

type Props = {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    /** The taken company name, as typed on the sign-up form. */
    company: string;
    /** Name and email already typed on the sign-up form. */
    initial: { name: string; email: string };
};

/**
 * Sign-up found the company name taken: ask that workspace's admins to invite you. They get an email
 * and decide; we never say who they are, or whether the request reached anyone.
 */
export const RequestAccessDialog = ({ isOpen, onOpenChange, company, initial }: Props) => (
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
            <Dialog className="outline-none">{({ close }) => <RequestForm company={company} initial={initial} close={close} />}</Dialog>
        </Modal>
    </ModalOverlay>
);

const RequestForm = ({ company, initial, close }: { company: string; initial: Props["initial"]; close: () => void }) => {
    const { values, field, validateAll, showError } = useValidatedFields({ name: validateName, email: validateWorkEmail }, initial);
    const [pending, setPending] = useState(false);
    const [sent, setSent] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFormError(null);
        if (pending || !validateAll()) return;
        setPending(true);
        const result = await apiPost("/api/join-requests", { company, name: values.name, email: values.email });
        setPending(false);
        if (result.ok) return setSent(true);
        const { field: key, message } = result.error;
        if (key === "name" || key === "email") showError(key, message);
        else setFormError(message);
    };

    if (sent) {
        return (
            <div className="flex flex-col gap-6 p-6">
                <div className="flex flex-col gap-1">
                    <Heading slot="title" className="text-md font-medium text-neutral-900">
                        Request sent
                    </Heading>
                    <p className="text-sm text-neutral-600">
                        We&rsquo;ve asked {company}&rsquo;s workspace admins to invite you. If they do, you&rsquo;ll get an email at{" "}
                        <span className="font-medium text-neutral-900">{values.email.trim()}</span> with a link to join.
                    </p>
                </div>
                <div className="flex justify-end">
                    <AriaButton onPress={close} className={appPrimaryButton} autoFocus>
                        Done
                    </AriaButton>
                </div>
            </div>
        );
    }

    return (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6 p-6">
            <div className="flex flex-col gap-1">
                <Heading slot="title" className="text-md font-medium text-neutral-900">
                    Request access to {company}
                </Heading>
                <p className="text-sm text-neutral-600">We&rsquo;ll email the workspace&rsquo;s admins and they can invite you.</p>
            </div>
            <div className="flex flex-col gap-4">
                <AuthField label="Your full name" name="name" placeholder="e.g. Elsa Gozie" icon={UserIcon} isRequired autoComplete="name" {...field("name")} />
                <AuthField
                    label="Your work email"
                    name="email"
                    type="email"
                    placeholder="e.g. elsa@workemail.com"
                    icon={MailIcon}
                    isRequired
                    autoComplete="email"
                    {...field("email")}
                />
                <FormError message={formError} />
            </div>
            <div className="flex justify-end gap-2">
                <AriaButton onPress={close} className={appGhostButton}>
                    Cancel
                </AriaButton>
                <AriaButton type="submit" isPending={pending} className={appPrimaryButton}>
                    {pending ? "Sending…" : "Send request"}
                </AriaButton>
            </div>
        </form>
    );
};
