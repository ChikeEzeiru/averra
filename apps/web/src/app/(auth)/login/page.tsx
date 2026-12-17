import type { Metadata } from "next";
import { redirectIfSignedIn } from "@/lib/session";
import { AuthIntro } from "@/components/application/auth/auth-ui";
import { LegalNote } from "@/components/application/auth/legal-note";
import { SignInForm } from "@/components/application/auth/sign-in-form";

export const metadata: Metadata = {
    title: "Log in · Averra",
};

export default async function LoginPage() {
    await redirectIfSignedIn();
    return (
        <>
            <div className="flex flex-col gap-8">
                <AuthIntro title="Log in to Averra">
                    <p>Welcome back. Sign in to see how your team&rsquo;s day is going.</p>
                </AuthIntro>
                <SignInForm />
            </div>

            <LegalNote />
        </>
    );
}
