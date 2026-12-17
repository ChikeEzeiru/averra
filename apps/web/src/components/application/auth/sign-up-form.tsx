"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { Button as AriaButton } from "react-aria-components";
import { BuildingIcon, LockIcon, MailIcon, UserIcon } from "@/components/icons";
import { apiPost } from "@/lib/api";
import { AuthField, FormError, PasswordToggle, primaryButton } from "./auth-ui";
import { useValidatedFields } from "./use-validated-fields";
import { PASSWORD_MIN, validateCompany, validateName, validatePassword, validateWorkEmail } from "./validation";

export const SignUpForm = () => {
    // Order here is the order fields are checked, and which one gets focus first.
    const router = useRouter();
    const { values, field, validateAll, showError } = useValidatedFields({
        company: validateCompany,
        email: validateWorkEmail,
        name: validateName,
        password: validatePassword,
    });

    const [showPassword, setShowPassword] = useState(false);
    const [pending, setPending] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFormError(null);
        if (pending || !validateAll()) return;
        setShowPassword(false); // don't leave the password on screen after submitting
        setPending(true);
        const result = await apiPost<{ email: string }>("/api/signup", values);
        if (result.ok) {
            router.push(`/verify-email?email=${encodeURIComponent(result.data.email)}`);
            return; // stay "pending" while the next page loads
        }
        setPending(false);
        const { field: key, message } = result.error;
        if (key === "company" || key === "email" || key === "name" || key === "password") showError(key, message);
        else setFormError(message);
    };

    return (
        <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-10">
            <div className="flex flex-col gap-4">
                <AuthField
                    label="Company name"
                    name="company"
                    placeholder="e.g. Northwind Foods"
                    icon={BuildingIcon}
                    isRequired
                    autoComplete="organization"
                    {...field("company")}
                />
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
                <AuthField label="Your full name" name="name" placeholder="e.g. Elsa Gozie" icon={UserIcon} isRequired autoComplete="name" {...field("name")} />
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
            </div>

            <div className="flex flex-col gap-4">
                <FormError message={formError} />
                <AriaButton type="submit" isPending={pending} className={primaryButton}>
                    {pending ? "Creating your workspace…" : "Continue"}
                </AriaButton>
                <p className="text-center text-sm text-neutral-600">
                    Already have a workspace?{" "}
                    <Link href="/login" className="font-medium text-neutral-900 underline-offset-2 hover:underline">
                        Log in
                    </Link>
                </p>
            </div>
        </form>
    );
};
