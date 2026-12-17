import type { Metadata } from "next";
import { redirectIfSignedIn } from "@/lib/session";
import { AuthIntro } from "@/components/application/auth/auth-ui";
import { LegalNote } from "@/components/application/auth/legal-note";
import { SignUpForm } from "@/components/application/auth/sign-up-form";

export const metadata: Metadata = {
    title: "Create a workspace · Averra",
};

export default async function SignUpPage() {
    await redirectIfSignedIn();
    return (
        <>
            <div className="flex flex-col gap-8">
                <AuthIntro title="Create a workspace">
                    <p>
                        Averra gives field sales teams one place to plan routes, record visits and orders, and see how every rep&rsquo;s day is going. Set up
                        your company&rsquo;s workspace to get started.
                    </p>
                    <p>You can configure your distribution network, products &amp; teams after signing up.</p>
                </AuthIntro>
                <SignUpForm />
            </div>

            <LegalNote>
                <p>Setting up Averra for a company? You&rsquo;ll become its initial workspace administrator.</p>
            </LegalNote>
        </>
    );
}
