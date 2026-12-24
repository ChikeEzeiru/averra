"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { Button as AriaButton } from "react-aria-components";
import { ArrowRightIcon, AtSignIcon, BuildingIcon, LockIcon } from "@/components/icons";
import { apiPost } from "@/lib/api";
import { WORKSPACE_KEY } from "./storage-keys";
import { cx } from "@/utils/cx";
import { AuthField, AuthIntro, FormError, PasswordToggle, primaryButton, textButton } from "./auth-ui";
import { useEnterApp } from "./auth-shell";
import { TwoStepCode, TwoStepSetupSteps } from "./two-step";
import type { TwoStepSetup } from "./two-step";
import { useValidatedFields } from "./use-validated-fields";
import { validateIdentifier, validateSignInPassword, validateWorkspace } from "./validation";

/** The workspace handle last used on this device, so people signing in by username type it once. */

const isEmail = (identifier: string) => identifier.includes("@");

/** Only same-site paths, so a crafted ?next= link can't send people elsewhere after signing in. */
const safeNext = (next: string | null) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/");

/**
 * Two steps, like Stripe and Linear: who you are (work email, or username), then your password.
 * Usernames are only unique within a workspace, so signing in with one also asks for the workspace.
 * The Averra team then has a second step: a code from their authenticator app (set up the first time).
 */
export const SignInForm = () => {
    const router = useRouter();
    const enterApp = useEnterApp();
    const params = useSearchParams();
    const next = safeNext(params.get("next"));
    const [step, setStep] = useState<"identify" | "password" | "code" | "setup">("identify");
    const [showPassword, setShowPassword] = useState(false);
    const [pending, setPending] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [setup, setSetup] = useState<TwoStepSetup | null>(null);

    // ?email= (from sign-up's "Log in instead") fills in the first step.
    const who = useValidatedFields({ identifier: validateIdentifier }, { identifier: params.get("email") ?? "" });
    const identifier = who.values.identifier.trim();
    const byUsername = !isEmail(identifier);
    const secret = useValidatedFields({
        workspace: (value: string) => (byUsername ? validateWorkspace(value) : null),
        password: validateSignInPassword,
    });

    const onIdentify = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!who.validateAll()) return;
        if (byUsername && !secret.values.workspace) {
            const saved = window.localStorage.getItem(WORKSPACE_KEY);
            if (saved) secret.field("workspace").onChange(saved);
        }
        setFormError(null);
        setStep("password");
    };

    const onSignIn = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFormError(null);
        if (pending || !secret.validateAll()) return;
        setShowPassword(false);
        setPending(true);
        const workspace = secret.values.workspace.trim().toLowerCase();
        const result = await apiPost<{ twoStep: "code" | "setup" | null }>("/api/sign-in", {
            identifier,
            workspace: byUsername ? workspace : undefined,
            password: secret.values.password,
        });
        if (result.ok) {
            if (byUsername) window.localStorage.setItem(WORKSPACE_KEY, workspace);
            if (!result.data.twoStep) return enterApp(next);
            if (result.data.twoStep === "code") {
                setPending(false);
                return setStep("code");
            }
            const started = await apiPost<TwoStepSetup>("/api/two-step/start", { password: secret.values.password });
            setPending(false);
            if (!started.ok) return setFormError(started.error.message);
            setSetup(started.data);
            return setStep("setup");
        }
        setPending(false);
        const { code, field, message, email } = result.error;
        if (code === "email_not_verified" && email) {
            router.push(`/verify-email?email=${encodeURIComponent(email)}`);
            return;
        }
        if (field === "password" || field === "workspace") secret.showError(field, message);
        else setFormError(message);
    };

    const startAgain = (message: string) => {
        setSetup(null);
        secret.field("password").onChange("");
        setFormError(message);
        setStep("password");
    };

    if (step === "code") return <TwoStepCode onDone={() => enterApp(next)} onStartAgain={startAgain} />;
    if (step === "setup" && setup) return <TwoStepSetupSteps setup={setup} onDone={() => enterApp(next)} onStartAgain={startAgain} />;

    const intro = (
        <AuthIntro title="Log in to Averra">
            <p>Welcome back. Sign in to see how your team&rsquo;s day is going.</p>
        </AuthIntro>
    );

    const footer = (
        <p className="text-center text-sm text-neutral-600">
            New to Averra?{" "}
            <Link href="/signup" className="font-medium text-neutral-900 underline-offset-2 hover:underline">
                Create a workspace
            </Link>
        </p>
    );

    if (step === "identify") {
        return (
            <div className="flex w-full flex-col gap-8">
                {intro}
                <div className="flex w-full flex-col gap-4">
                    <form onSubmit={onIdentify} noValidate className="w-full">
                        <AuthField
                            label="Work email or username"
                            name="identifier"
                            placeholder="e.g. elsa@workemail.com or ElsaGozie"
                            icon={AtSignIcon}
                            isRequired
                            autoFocus
                            autoComplete="username"
                            {...who.field("identifier")}
                            trailing={
                                <AriaButton type="submit" aria-label="Continue" className={cx(primaryButton, "size-7 shrink-0 p-0")}>
                                    <ArrowRightIcon size={16} weight={1.5} />
                                </AriaButton>
                            }
                        />
                    </form>
                    {footer}
                </div>
            </div>
        );
    }

    return (
        <div className="flex w-full flex-col gap-8">
            {intro}
            <form onSubmit={onSignIn} noValidate className="flex w-full flex-col gap-10">
                <div className="flex flex-col gap-4">
                    {/* Who's signing in, with a way back to step one */}
                    <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="min-w-0 truncate text-neutral-900">{identifier}</span>
                        <button
                            type="button"
                            className={cx(textButton, "shrink-0")}
                            onClick={() => {
                                setFormError(null);
                                setStep("identify");
                            }}
                        >
                            Change
                        </button>
                    </div>
                    {/* Hidden copy of the identifier, so password managers save the pair */}
                    <input type="text" name="username" autoComplete="username" value={identifier} readOnly hidden />

                    {byUsername && (
                        <AuthField
                            label="Workspace"
                            name="workspace"
                            placeholder="e.g. northwind-foods"
                            icon={BuildingIcon}
                            isRequired
                            autoFocus={!secret.values.workspace}
                            hint="from your invite email"
                            {...secret.field("workspace")}
                        />
                    )}
                    <AuthField
                        label="Password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••••••"
                        icon={LockIcon}
                        isRequired
                        autoFocus={!byUsername || !!secret.values.workspace}
                        autoComplete="current-password"
                        trailing={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword((shown) => !shown)} />}
                        {...secret.field("password")}
                    />
                </div>

                <div className="flex flex-col gap-4">
                    <FormError message={formError} />
                    <AriaButton type="submit" isPending={pending} className={primaryButton}>
                        {pending ? "Logging in…" : "Log in"}
                    </AriaButton>
                    {footer}
                </div>
            </form>
        </div>
    );
};
