"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Button as AriaButton } from "react-aria-components";
import { KeyIcon } from "@/components/icons";
import { apiPost } from "@/lib/api";
import { AuthField, FormError, primaryButton, textButton } from "./auth-ui";
import { useValidatedFields } from "./use-validated-fields";
import { validateCode } from "./validation";

const RESEND_WAIT = 30; // seconds between "Resend code" presses

/** "Check your inbox": the 6-digit code from the verification email. Success signs the person in. */
export const VerifyEmailForm = ({ email }: { email: string }) => {
    const router = useRouter();
    const { values, field, validateAll, showError } = useValidatedFields({ code: validateCode });
    const [pending, setPending] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [wait, setWait] = useState(RESEND_WAIT); // a code was just sent

    useEffect(() => {
        if (wait <= 0) return;
        const timer = setTimeout(() => setWait((w) => w - 1), 1000);
        return () => clearTimeout(timer);
    }, [wait]);

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFormError(null);
        if (pending || !validateAll()) return;
        setPending(true);
        const result = await apiPost("/api/verify-email", { email, code: values.code });
        if (result.ok) {
            router.replace("/");
            router.refresh();
            return;
        }
        setPending(false);
        if (result.error.field === "code") showError("code", result.error.message);
        else setFormError(result.error.message);
    };

    const resend = async () => {
        setFormError(null);
        setNotice(null);
        setWait(RESEND_WAIT);
        const result = await apiPost("/api/resend-code", { email });
        if (result.ok) setNotice(`We've sent a new code to ${email}.`);
        else setFormError(result.error.message);
    };

    const codeField = field("code");

    return (
        <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-10">
            <div className="flex flex-col gap-3">
                <AuthField
                    label="Verification code"
                    name="code"
                    placeholder="6-digit code"
                    icon={KeyIcon}
                    isRequired
                    autoFocus
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={7}
                    {...codeField}
                    // Keep digits only (and a space, for codes pasted as "123 456")
                    onChange={(value) => codeField.onChange(value.replace(/[^\d ]/g, ""))}
                />
                <p className="text-sm text-neutral-600" aria-live="polite">
                    {notice ?? "Didn't get it? Check your spam folder, or "}
                    {!notice && (
                        <button type="button" onClick={resend} disabled={wait > 0} className={textButton}>
                            {wait > 0 ? `resend in ${wait}s` : "resend the code"}
                        </button>
                    )}
                </p>
            </div>

            <div className="flex flex-col gap-4">
                <FormError message={formError} />
                <AriaButton type="submit" isPending={pending} className={primaryButton}>
                    {pending ? "Checking…" : "Verify email"}
                </AriaButton>
                <p className="text-center text-sm text-neutral-600">
                    Wrong email?{" "}
                    <Link href="/signup" className="font-medium text-neutral-900 underline-offset-2 hover:underline">
                        Start again
                    </Link>
                </p>
            </div>
        </form>
    );
};
