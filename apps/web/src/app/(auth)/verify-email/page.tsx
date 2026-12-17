import type { Metadata } from "next";
import { redirectIfSignedIn } from "@/lib/session";
import { redirect } from "next/navigation";
import { AuthIntro } from "@/components/application/auth/auth-ui";
import { LegalNote } from "@/components/application/auth/legal-note";
import { VerifyEmailForm } from "@/components/application/auth/verify-email-form";

export const metadata: Metadata = {
    title: "Check your inbox · Averra",
};

export default async function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
    await redirectIfSignedIn();
    const { email } = await searchParams;
    if (typeof email !== "string" || !email.includes("@")) redirect("/signup");

    return (
        <>
            <div className="flex flex-col gap-8">
                <AuthIntro title="Check your inbox">
                    <p>
                        We&rsquo;ve sent a 6-digit code to <span className="font-medium text-neutral-900">{email}</span>. Enter it below to confirm it&rsquo;s
                        your email. The code expires in 10 minutes.
                    </p>
                </AuthIntro>
                <VerifyEmailForm email={email} />
            </div>

            <LegalNote />
        </>
    );
}
