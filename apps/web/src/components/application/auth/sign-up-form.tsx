"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { Button as AriaButton } from "react-aria-components";
import { BuildingIcon, LockIcon, MailIcon, UserIcon } from "@/components/icons";
import { AuthField, primaryButton } from "./auth-ui";

export const SignUpForm = () => {
    // Auth isn't wired up yet; keep the page from reloading on submit.
    const onSubmit = (event: FormEvent<HTMLFormElement>) => event.preventDefault();

    return (
        <form onSubmit={onSubmit} className="flex w-full flex-col gap-10">
            <div className="flex flex-col gap-4">
                <AuthField label="Company name" name="company" placeholder="e.g. Northwind Foods" icon={BuildingIcon} isRequired autoComplete="organization" />
                <AuthField label="Your work email" name="email" type="email" placeholder="e.g. elsa@workemail.com" icon={MailIcon} isRequired autoComplete="email" />
                <AuthField label="Your full name" name="name" placeholder="e.g. Elsa Gozie" icon={UserIcon} isRequired autoComplete="name" />
                <AuthField
                    label="Create a password"
                    name="password"
                    type="password"
                    placeholder="••••••••••••"
                    icon={LockIcon}
                    isRequired
                    autoComplete="new-password"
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
