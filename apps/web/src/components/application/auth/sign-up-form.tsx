"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { Button as AriaButton } from "react-aria-components";
import { BuildingIcon, LockIcon, MailIcon, UserIcon } from "@/components/icons";
import { apiPost } from "@/lib/api";
import { RequestAccessDialog } from "./request-access-dialog";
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
    // The email the server said already has an account; its error then links to log in.
    const [registered, setRegistered] = useState<string | null>(null);
    // The company name the server said is taken; its error then offers to ask that workspace's admins.
    const [taken, setTaken] = useState<string | null>(null);
    const [requesting, setRequesting] = useState(false);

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
        if (result.error.code === "email_registered") setRegistered(values.email);
        if (result.error.code === "workspace_taken") setTaken(values.company);
        if (key === "company" || key === "email" || key === "name" || key === "password") showError(key, message);
        else setFormError(message);
    };

    const emailField = field("email");
    const companyField = field("company");

    return (
        <>
            <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-16">
                <div className="flex flex-col gap-4">
                    <AuthField
                        label="Company name"
                        name="company"
                        placeholder="e.g. HC Foods"
                        icon={BuildingIcon}
                        isRequired
                        autoComplete="organization"
                        {...companyField}
                        error={
                            companyField.error && taken === values.company ? (
                                <>
                                    {companyField.error} If you&rsquo;re part of this company you can{" "}
                                    <button
                                        type="button"
                                        onClick={() => setRequesting(true)}
                                        className="cursor-pointer font-medium text-danger-700 underline underline-offset-2 hover:text-danger-800"
                                    >
                                        request access
                                    </button>
                                </>
                            ) : (
                                companyField.error
                            )
                        }
                    />
                    <AuthField
                        label="Your work email"
                        name="email"
                        type="email"
                        placeholder="e.g. elsa@workemail.com"
                        icon={MailIcon}
                        isRequired
                        autoComplete="email"
                        {...emailField}
                        error={
                            emailField.error && registered === values.email ? (
                                <>
                                    {emailField.error}{" "}
                                    <Link
                                        href={`/login?email=${encodeURIComponent(values.email.trim())}`}
                                        className="font-medium text-danger-700 underline underline-offset-2 hover:text-danger-800"
                                    >
                                        Log in instead
                                    </Link>
                                </>
                            ) : (
                                emailField.error
                            )
                        }
                    />
                    <AuthField
                        label="Your full name"
                        name="name"
                        placeholder="e.g. Elsa Gozie"
                        icon={UserIcon}
                        isRequired
                        autoComplete="name"
                        {...field("name")}
                    />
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

                <div className="flex flex-col gap-3">
                    <FormError message={formError} />
                    <AriaButton type="submit" isPending={pending} className={primaryButton}>
                        {pending ? "Creating your workspace…" : "Continue"}
                    </AriaButton>
                    <p className="text-center text-sm text-neutral-700">
                        Already have a workspace?{" "}
                        <Link href="/login" className="ml-1 font-semibold text-neutral-700 underline-offset-2 hover:underline">
                            Login
                        </Link>
                    </p>
                </div>
            </form>
            {/* Outside the form: React bubbles the dialog's submit through the portal */}
            <RequestAccessDialog
                isOpen={requesting}
                onOpenChange={setRequesting}
                company={values.company.trim()}
                initial={{ name: values.name, email: values.email }}
            />
        </>
    );
};
