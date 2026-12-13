"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { Button as AriaButton } from "react-aria-components";
import { BuildingIcon, LockIcon, MailIcon, UserIcon } from "@/components/icons";
import { AuthField, primaryButton } from "./auth-ui";
import { useValidatedFields } from "./use-validated-fields";
import { PASSWORD_MIN, validateCompany, validateName, validatePassword, validateWorkEmail } from "./validation";

export const SignUpForm = () => {
    // Order here is the order fields are checked, and which one gets focus first.
    const { field, validateAll } = useValidatedFields({
        company: validateCompany,
        email: validateWorkEmail,
        name: validateName,
        password: validatePassword,
    });

    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!validateAll()) return;
        // Auth isn't wired up yet: this is where the workspace gets created.
    };

    return (
        <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-10">
            <div className="flex flex-col gap-4">
                <AuthField label="Company name" name="company" placeholder="e.g. Northwind Foods" icon={BuildingIcon} isRequired autoComplete="organization" {...field("company")} />
                <AuthField label="Your work email" name="email" type="email" placeholder="e.g. elsa@workemail.com" icon={MailIcon} isRequired autoComplete="email" {...field("email")} />
                <AuthField label="Your full name" name="name" placeholder="e.g. Elsa Gozie" icon={UserIcon} isRequired autoComplete="name" {...field("name")} />
                <AuthField
                    label="Create a password"
                    name="password"
                    type="password"
                    placeholder="••••••••••••"
                    icon={LockIcon}
                    isRequired
                    autoComplete="new-password"
                    hint={`at least ${PASSWORD_MIN} characters`}
                    {...field("password")}
                />
            </div>

            <div className="flex flex-col gap-4">
                <AriaButton type="submit" className={primaryButton}>
                    Continue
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
