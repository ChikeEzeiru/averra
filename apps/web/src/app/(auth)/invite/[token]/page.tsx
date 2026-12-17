import type { Metadata } from "next";
import Link from "next/link";
import { AcceptInviteForm } from "@/components/application/auth/accept-invite-form";
import { AuthIntro } from "@/components/application/auth/auth-ui";
import { LegalNote } from "@/components/application/auth/legal-note";
import { getInvite } from "@/lib/session";

export const metadata: Metadata = {
    title: "Join your team · Averra",
};

export default async function AcceptInvitePage({ params }: PageProps<"/invite/[token]">) {
    const { token } = await params;
    const result = await getInvite(token);

    if (!result.ok) {
        return (
            <>
                <div className="flex flex-col gap-8">
                    <AuthIntro title="This invite can't be used">
                        <p>{result.message}</p>
                    </AuthIntro>
                    <Link href="/login" className="text-sm font-medium text-neutral-900 underline-offset-2 hover:underline">
                        Go to log in
                    </Link>
                </div>
                <LegalNote />
            </>
        );
    }

    const { invite } = result;
    return (
        <>
            <div className="flex flex-col gap-8">
                <AuthIntro title={`Join ${invite.workspace.name}`}>
                    <p>
                        {invite.inviter ?? "Your workspace admin"} has invited you to {invite.workspace.name} on Averra as{" "}
                        {/^[aeiou]/i.test(invite.roleLabel) ? "an" : "a"} {invite.roleLabel.toLowerCase()}. Choose a username and password to get started.
                    </p>
                </AuthIntro>
                <AcceptInviteForm token={token} invite={invite} />
            </div>
            <LegalNote />
        </>
    );
}
