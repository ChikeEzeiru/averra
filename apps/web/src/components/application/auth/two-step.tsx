"use client";

import { useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Button as AriaButton } from "react-aria-components";
import { encode } from "uqr";
import { KeyIcon } from "@/components/icons";
import { apiPost } from "@/lib/api";
import type { ApiError } from "@/lib/api";
import { AuthField, AuthIntro, FormError, primaryButton, secondaryButton, textButton } from "./auth-ui";
import { CODE_LENGTH, CodeInput } from "./code-input";
import { validateCode } from "./validation";
import { cx } from "@/utils/cx";

/** Two-step sign-in for the Averra team: the steps after the password on the login page. */

export type TwoStepSetup = { uri: string; secret: string; backupCodes: string[] };

/** The six code boxes and their button. Checks as soon as the sixth digit is in, like the email code. */
const AppCodeForm = ({
    path,
    label,
    button,
    onDone,
    onStartAgain,
    children,
}: {
    path: string;
    label: string;
    button: string;
    onDone: () => void;
    /** The sign-in ran out or was locked: back to the password, with why. */
    onStartAgain: (message: string) => void;
    children?: ReactNode;
}) => {
    const [code, setCode] = useState("");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [shakeKey, setShakeKey] = useState(0);
    const [formError, setFormError] = useState<string | null>(null);
    const input = useRef<HTMLInputElement>(null);

    const wrong = (message: string) => {
        setError(message);
        setShakeKey((key) => key + 1);
        // Once the field is enabled again
        requestAnimationFrame(() => {
            input.current?.focus();
            input.current?.select();
        });
    };

    const check = async (value: string) => {
        if (pending) return;
        setFormError(null);
        if (validateCode(value)) return wrong("Enter the 6-digit code from your app");
        setPending(true);
        const result = await apiPost(path, { code: value });
        if (result.ok) return onDone();
        setPending(false);
        if (result.error.field === "code") wrong(result.error.message);
        else if (needsRestart(result.error)) onStartAgain(result.error.message);
        else setFormError(result.error.message);
    };

    const onChange = (value: string) => {
        setCode(value);
        if (error) setError(null);
        if (value.length === CODE_LENGTH && code.length < CODE_LENGTH) void check(value);
    };

    return (
        <form
            onSubmit={(event) => {
                event.preventDefault();
                void check(code);
            }}
            noValidate
            className="flex w-full flex-col gap-10"
        >
            <div className="flex flex-col gap-3">
                <CodeInput label={label} value={code} onChange={onChange} error={error} shakeKey={shakeKey} disabled={pending} inputRef={input} />
                {children}
            </div>
            <div className="flex flex-col gap-4">
                <FormError message={formError} />
                <AriaButton type="submit" isPending={pending} className={primaryButton}>
                    {pending ? "Checking…" : button}
                </AriaButton>
            </div>
        </form>
    );
};

const needsRestart = (error: ApiError) => ["start_again", "already_on", "two_step_failed"].includes(error.code);

/** Logging in: a code from the app, or a backup code if the phone isn't to hand. */
export const TwoStepCode = ({ onDone, onStartAgain }: { onDone: () => void; onStartAgain: (message: string) => void }) => {
    const [useBackup, setUseBackup] = useState(false);
    const [backupCode, setBackupCode] = useState("");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);

    if (!useBackup)
        return (
            <div className="flex flex-col gap-8">
                <AuthIntro title="Enter your code">
                    <p>Open your authenticator app and enter the 6-digit code for Averra.</p>
                </AuthIntro>
                <AppCodeForm path="/api/two-step/verify" label="Code from your app" button="Log in" onDone={onDone} onStartAgain={onStartAgain}>
                    <button type="button" className={cx(textButton, "self-start text-xs")} onClick={() => setUseBackup(true)}>
                        Use a backup code
                    </button>
                </AppCodeForm>
            </div>
        );

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (pending) return;
        setFormError(null);
        if (!backupCode.trim()) return setError("You've not entered a backup code");
        setPending(true);
        const result = await apiPost("/api/two-step/verify", { backupCode });
        if (result.ok) return onDone();
        setPending(false);
        if (result.error.field === "code") setError(result.error.message);
        else if (needsRestart(result.error)) onStartAgain(result.error.message);
        else setFormError(result.error.message);
    };

    return (
        <div className="flex flex-col gap-8">
            <AuthIntro title="Use a backup code">
                <p>Enter one of the codes you saved when you set up two-step sign-in. Each works once.</p>
                <p>Lost those too? Ask another Averra admin to reset your two-step sign-in.</p>
            </AuthIntro>
            <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-10">
                <div className="flex flex-col gap-3">
                    <AuthField
                        label="Backup code"
                        name="backup-code"
                        placeholder="e.g. K7QMX-2BTRA"
                        icon={KeyIcon}
                        isRequired
                        autoFocus
                        autoComplete="off"
                        value={backupCode}
                        onChange={(value) => {
                            setBackupCode(value);
                            setError(null);
                        }}
                        error={error}
                    />
                    <button type="button" className={cx(textButton, "self-start text-xs")} onClick={() => setUseBackup(false)}>
                        Use your authenticator app
                    </button>
                </div>
                <div className="flex flex-col gap-4">
                    <FormError message={formError} />
                    <AriaButton type="submit" isPending={pending} className={primaryButton}>
                        {pending ? "Checking…" : "Log in"}
                    </AriaButton>
                </div>
            </form>
        </div>
    );
};

/** The QR code, drawn here so the secret never leaves the browser. */
const QrCode = ({ value }: { value: string }) => {
    const { data, size } = encode(value, { border: 0 });
    const path = data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ""))).join("");
    return (
        <svg
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label="QR code for your authenticator app"
            shapeRendering="crispEdges"
            className="size-40 shrink-0"
        >
            <path d={path} fill="#000" />
        </svg>
    );
};

const CopyButton = ({ text, label }: { text: string; label: string }) => {
    const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
    const copy = async () => {
        const ok = await navigator.clipboard.writeText(text).then(
            () => true,
            () => false,
        );
        setState(ok ? "copied" : "failed");
        setTimeout(() => setState("idle"), 2000);
    };
    return (
        <button type="button" onClick={copy} className={cx(textButton, "self-start text-xs")}>
            <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy" : label}</span>
        </button>
    );
};

/** First time: add Averra to an authenticator app, prove it works, then save the backup codes. */
export const TwoStepSetupSteps = ({ setup, onDone, onStartAgain }: { setup: TwoStepSetup; onDone: () => void; onStartAgain: (message: string) => void }) => {
    const [confirmed, setConfirmed] = useState(false);

    if (!confirmed)
        return (
            <div className="flex flex-col gap-8">
                <AuthIntro title="Set up two-step sign-in">
                    <p>
                        Everyone on the Averra team needs this, because you can reach customers&rsquo; data. Scan the code with an authenticator app, such as
                        Google Authenticator or 1Password, then enter the 6 digits it shows.
                    </p>
                </AuthIntro>
                <div className="flex items-center gap-5">
                    <div className="rounded-xs bg-white p-3 ring-1 ring-neutral-200 ring-inset">
                        <QrCode value={setup.uri} />
                    </div>
                    <div className="flex min-w-0 flex-col items-start gap-1.5 text-xs text-neutral-600">
                        <p>Can&rsquo;t scan it? Enter this key in your app instead:</p>
                        <p className="font-mono break-words text-neutral-900">{setup.secret.match(/.{1,4}/g)?.join(" ")}</p>
                        <CopyButton text={setup.secret} label="Copy key" />
                    </div>
                </div>
                <AppCodeForm
                    path="/api/two-step/confirm"
                    label="Code from your app"
                    button="Turn on"
                    onDone={() => setConfirmed(true)}
                    onStartAgain={onStartAgain}
                />
            </div>
        );

    const text = setup.backupCodes.join("\n");
    const download = () => {
        const url = URL.createObjectURL(new Blob([`Averra backup codes. Each one works once.\n\n${text}\n`], { type: "text/plain" }));
        const link = Object.assign(document.createElement("a"), { href: url, download: "averra-backup-codes.txt" });
        link.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="flex flex-col gap-8">
            <AuthIntro title="Save your backup codes">
                <p>If you lose your phone, one of these gets you in. Each works once. Keep them somewhere safe: you won&rsquo;t see them again.</p>
            </AuthIntro>
            <div className="flex flex-col gap-3">
                <ul className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-xs bg-white p-4 font-mono text-sm text-neutral-900 ring-1 ring-neutral-200 ring-inset">
                    {setup.backupCodes.map((code) => (
                        <li key={code}>{code}</li>
                    ))}
                </ul>
                <CopyButton text={text} label="Copy codes" />
            </div>
            <div className="flex flex-col gap-3">
                <AriaButton onPress={download} className={secondaryButton}>
                    Download codes
                </AriaButton>
                <AriaButton onPress={onDone} className={primaryButton}>
                    I&rsquo;ve saved them
                </AriaButton>
            </div>
        </div>
    );
};
