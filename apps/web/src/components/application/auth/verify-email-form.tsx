"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Button as AriaButton } from "react-aria-components";
import { CheckIcon, LoaderIcon } from "@/components/icons";
import { apiPost } from "@/lib/api";
import { useEnterApp } from "./auth-shell";
import { CODE_LENGTH, CodeInput } from "./code-input";
import { FormError, primaryButton, textButton } from "./auth-ui";
import { validateCode } from "./validation";
import { cx } from "@/utils/cx";

const RESEND_WAIT = 30; // seconds between "Resend code" presses
/** How long "Workspace created" shows before the app opens. */
const CREATED_HOLD_MS = 900;

type Status = "idle" | "verifying" | "created";

/**
 * Step 2, "Verify your email" (Figma 261:15635): the 6-digit code from the verification email.
 * The code is checked as soon as the sixth digit is in (or on Continue). The button shows
 * "Verifying email…", then "Workspace created" with a check, then the dashboard opens with the hand-off animation.
 * A wrong code turns the boxes red and shakes them.
 */
export const VerifyEmailForm = ({ email }: { email: string }) => {
    const enterApp = useEnterApp();
    const [code, setCode] = useState("");
    const [status, setStatus] = useState<Status>("idle");
    const [error, setError] = useState<string | null>(null);
    const [shakeKey, setShakeKey] = useState(0);
    const [formError, setFormError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [wait, setWait] = useState(RESEND_WAIT); // a code was just sent
    const input = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (wait <= 0) return;
        const timer = setTimeout(() => setWait((w) => w - 1), 1000);
        return () => clearTimeout(timer);
    }, [wait]);

    const fail = (message: string) => {
        setError(message);
        setShakeKey((key) => key + 1);
        input.current?.focus();
        input.current?.select();
    };

    const verify = async (value: string) => {
        if (status !== "idle") return;
        setFormError(null);
        const problem = validateCode(value);
        if (problem) return fail(problem);
        setStatus("verifying");
        const result = await apiPost("/api/verify-email", { email, code: value });
        if (result.ok) {
            setStatus("created");
            // Only sign-up leaves an email unconfirmed: this is a new workspace's admin, who lands on the dashboard
            setTimeout(() => enterApp("/"), CREATED_HOLD_MS);
            return;
        }
        setStatus("idle");
        if (result.error.field === "code") fail(result.error.message);
        else setFormError(result.error.message);
    };

    const onChange = (value: string) => {
        setCode(value);
        if (error) setError(null);
        if (value.length === CODE_LENGTH && code.length < CODE_LENGTH) void verify(value);
    };

    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void verify(code);
    };

    const resend = async () => {
        setFormError(null);
        setNotice(null);
        setWait(RESEND_WAIT);
        const result = await apiPost("/api/resend-code", { email });
        if (result.ok) setNotice("We’ve sent a new code.");
        else setFormError(result.error.message);
    };

    return (
        <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-16">
            <div className="flex flex-col gap-1">
                <CodeInput
                    label="Secure code"
                    value={code}
                    onChange={onChange}
                    error={error}
                    shakeKey={shakeKey}
                    disabled={status !== "idle"}
                    inputRef={input}
                />
                <p className="text-xs text-neutral-600" aria-live="polite">
                    {notice ? `${notice} ` : <>Haven&rsquo;t received a code? </>}
                    <button type="button" onClick={resend} disabled={wait > 0} className={cx(textButton, "text-xs font-bold text-neutral-700")}>
                        {wait > 0 ? `Resend code in ${wait}s` : "Resend code"}
                    </button>
                </p>
            </div>

            <div className="flex flex-col gap-3">
                <FormError message={formError} />
                <AriaButton type="submit" isDisabled={status !== "idle"} className={cx(primaryButton, "disabled:cursor-default disabled:opacity-100")}>
                    {status === "verifying" ? (
                        <>
                            <LoaderIcon size={16} className="animate-spin motion-reduce:animate-none" aria-hidden />
                            Verifying email…
                        </>
                    ) : status === "created" ? (
                        <span className="flex animate-in items-center gap-1 duration-200 fade-in motion-reduce:animate-none">
                            <CheckIcon size={16} aria-hidden />
                            Workspace created
                        </span>
                    ) : (
                        "Continue"
                    )}
                </AriaButton>
            </div>
        </form>
    );
};
