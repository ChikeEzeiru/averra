import type { Metadata } from "next";
import { redirectIfSignedIn } from "@/lib/session";
import { redirect } from "next/navigation";
import { AuthIntro, TextLink } from "@/components/application/auth/auth-ui";
import { LegalNote } from "@/components/application/auth/legal-note";
import { VerifyEmailForm } from "@/components/application/auth/verify-email-form";

export const metadata: Metadata = {
    title: "Verify your email · Averra",
};

/** "c********@mail.com": the first letter and the domain, so it's recognisable on screen without showing the whole address. */
const maskEmail = (email: string) => {
    const at = email.lastIndexOf("@");
    return `${email.slice(0, 1)}********${email.slice(at)}`;
};

export default async function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
    await redirectIfSignedIn();
    const { email } = await searchParams;
    if (typeof email !== "string" || !email.includes("@")) redirect("/signup");

    return (
        <>
            <div className="flex flex-col gap-8">
                <AuthIntro title="Verify your email">
                    <p>
                        Kindly fill the input below with the code sent to your email <span className="font-bold text-neutral-700">{maskEmail(email)}</span>{" "}
                        {/* Unfinished sign-ups don't hold a company name, so the same one works again */}
                        <TextLink href="/signup" aria-label="Change email" className="underline">
                            Change
                        </TextLink>
                    </p>
                </AuthIntro>
                <VerifyEmailForm email={email} />
            </div>

            <LegalNote />
        </>
    );
}
