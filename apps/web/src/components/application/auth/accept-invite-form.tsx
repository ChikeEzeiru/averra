"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Button as AriaButton } from "react-aria-components";
import { USERNAME_TAKEN, usernameProblem } from "@averra/api/rules";
import { AtSignIcon, LockIcon, UserIcon } from "@/components/icons";
import { apiPost } from "@/lib/api";
import type { InviteDetails } from "@/lib/session";
import { AuthField, FormError, PasswordToggle, primaryButton } from "./auth-ui";
import { useValidatedFields } from "./use-validated-fields";
import { PASSWORD_MIN, validateName, validatePassword } from "./validation";

/** Wait this long after typing stops before asking whether a username is free. */
const CHECK_DELAY = 350;

/**
 * Accept an invite: confirm your name, choose a username (checked against the workspace as you
 * type) and a password. The invite link proves the email address, so there's no code step.
 */
export const AcceptInviteForm = ({ token, invite }: { token: string; invite: InviteDetails }) => {
    const router = useRouter();
    const { values, field, validateAll, showError, setError } = useValidatedFields({
        name: validateName,
        username: (value: string) => usernameProblem(value.trim()),
        password: validatePassword,
    });
    const [showPassword, setShowPassword] = useState(false);
    const [pending, setPending] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [checked, setChecked] = useState<string | null>(null); // the last username confirmed free

    // Prefill name and the suggested username once.
    const filled = useRef(false);
    useEffect(() => {
        if (filled.current) return;
        filled.current = true;
        field("name").onChange(invite.name);
        field("username").onChange(invite.suggestedUsername);
    });

    // Live check: is this username already used in the workspace?
    const username = values.username.trim();
    useEffect(() => {
        if (!username || usernameProblem(username)) return;
        const controller = new AbortController();
        const timer = setTimeout(async () => {
            const response = await fetch(`/api/invites/token/${encodeURIComponent(token)}/username?username=${encodeURIComponent(username)}`, {
                signal: controller.signal,
            }).catch(() => null);
            const result = (await response?.json().catch(() => null)) as { available?: boolean; message?: string } | null;
            if (!result) return;
            if (result.available) {
                setChecked(username);
                setError("username", null);
            } else {
                setChecked(null);
                setError("username", result.message ?? USERNAME_TAKEN);
            }
        }, CHECK_DELAY);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- re-check only when the username changes
    }, [username, token]);

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFormError(null);
        if (pending || !validateAll()) return;
        setShowPassword(false);
        setPending(true);
        const result = await apiPost<{ logIn?: string }>("/api/invites/accept", { token, name: values.name, username, password: values.password });
        if (result.ok) {
            // The Averra team logs in next, to set up two-step sign-in
            if (result.data.logIn) return router.replace(`/login?email=${encodeURIComponent(result.data.logIn)}`);
            router.replace("/");
            router.refresh();
            return;
        }
        setPending(false);
        const { field: key, message } = result.error;
        if (key === "name" || key === "username" || key === "password") showError(key, message);
        else setFormError(message);
    };

    return (
        <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-10">
            <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                    <span className="text-xs text-neutral-800">Work email</span>
                    <span className="text-sm text-neutral-900">{invite.email}</span>
                </div>
                <AuthField
                    label="Your full name"
                    name="name"
                    placeholder="e.g. Tunde Bello"
                    icon={UserIcon}
                    isRequired
                    autoComplete="name"
                    {...field("name")}
                />
                <div className="flex flex-col gap-1">
                    <AuthField
                        label="Username"
                        name="username"
                        placeholder="e.g. TundeBello"
                        icon={AtSignIcon}
                        isRequired
                        autoComplete="username"
                        hint="no spaces"
                        {...field("username")}
                    />
                    {checked === username && !field("username").error && <p className="text-xs text-success-700">Available</p>}
                </div>
                <AuthField
                    label="Create a password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••••••"
                    icon={LockIcon}
                    isRequired
                    autoComplete="new-password"
                    hint={`at least ${PASSWORD_MIN} characters`}
                    trailing={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword((shown) => !shown)} />}
                    {...field("password")}
                />
                <p className="text-xs text-neutral-600">
                    You can log in with your work email, or with your username and the workspace{" "}
                    <span className="font-medium text-neutral-900">{invite.workspace.slug}</span>.
                </p>
            </div>

            <div className="flex flex-col gap-4">
                <FormError message={formError} />
                <AriaButton type="submit" isPending={pending} className={primaryButton}>
                    {pending ? "Joining…" : `Join ${invite.workspace.name}`}
                </AriaButton>
            </div>
        </form>
    );
};
