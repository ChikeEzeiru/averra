"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { Button as AriaButton } from "react-aria-components";
import { ArrowRightIcon, MailIcon } from "@/components/icons";
import { cx } from "@/utils/cx";
import { AuthField, primaryButton } from "./auth-ui";
import { useValidatedFields } from "./use-validated-fields";
import { validateEmail } from "./validation";

/** Monochrome Google "G" so it sits on the dark button. */
const GoogleIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
        <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
    </svg>
);

export const SignInForm = () => {
    const { field, validateAll } = useValidatedFields({ email: validateEmail });

    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!validateAll()) return;
        // Auth isn't wired up yet: this is where the sign-in email gets sent.
    };

    return (
        <div className="flex w-full flex-col gap-4">
            <AriaButton className={cx(primaryButton, "w-full")}>
                <GoogleIcon className="size-4 shrink-0" />
                Sign in with Google
            </AriaButton>

            {/* OR divider */}
            <div className="flex items-center gap-3" aria-hidden>
                <span className="h-px flex-1 bg-neutral-200" />
                <span className="text-xs text-neutral-500 uppercase">or</span>
                <span className="h-px flex-1 bg-neutral-200" />
            </div>

            <form onSubmit={onSubmit} noValidate className="w-full">
                <AuthField
                    label="Sign in with email"
                    name="email"
                    type="email"
                    placeholder="e.g. elsa@workemail.com"
                    icon={MailIcon}
                    isRequired
                    autoComplete="email"
                    {...field("email")}
                    trailing={
                        <AriaButton type="submit" aria-label="Continue with email" className={cx(primaryButton, "size-7 shrink-0 p-0")}>
                            <ArrowRightIcon size={16} weight={1.5} />
                        </AriaButton>
                    }
                />
            </form>

            <p className="text-center text-sm text-neutral-600">
                New to Averra?{" "}
                <Link href="/signup" className="font-medium text-neutral-900 underline-offset-2 hover:underline">
                    Create a workspace
                </Link>
            </p>
        </div>
    );
};
