"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { Button as AriaButton } from "react-aria-components";
import { BuildingIcon, EyeIcon, EyeOffIcon, LockIcon, MailIcon, UserIcon } from "@/components/icons";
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

    const [showPassword, setShowPassword] = useState(false);

    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!validateAll()) return;
        setShowPassword(false); // don't leave the password on screen after submitting
        // Auth isn't wired up yet: this is where the workspace gets created.
    };

    const PasswordToggleIcon = showPassword ? EyeOffIcon : EyeIcon;

    return (
        <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-10">
            <div className="flex flex-col gap-4">
                <AuthField label="Company name" name="company" placeholder="e.g. Northwind Foods" icon={BuildingIcon} isRequired autoComplete="organization" {...field("company")} />
                <AuthField label="Your work email" name="email" type="email" placeholder="e.g. elsa@workemail.com" icon={MailIcon} isRequired autoComplete="email" {...field("email")} />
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
                    trailing={
                        // A plain button: preventing mousedown keeps focus (and the cursor) in the input; Tab still reaches it.
                        <button
                            type="button"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => setShowPassword((shown) => !shown)}
                            aria-label="Show password"
                            aria-pressed={showPassword}
                            className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-xs text-neutral-500 outline-focus-ring transition duration-100 ease-linear hover:text-neutral-800 focus-visible:outline-2"
                        >
                            <PasswordToggleIcon size={16} weight={1.5} />
                        </button>
                    }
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
