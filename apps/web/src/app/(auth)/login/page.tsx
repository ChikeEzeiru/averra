import type { Metadata } from "next";
import { redirectIfSignedIn } from "@/lib/session";
import { LegalNote } from "@/components/application/auth/legal-note";
import { SignInForm } from "@/components/application/auth/sign-in-form";

export const metadata: Metadata = {
    title: "Log in · Averra",
};

export default async function LoginPage() {
    await redirectIfSignedIn();
    return (
        <>
            <SignInForm />

            <LegalNote />
        </>
    );
}
