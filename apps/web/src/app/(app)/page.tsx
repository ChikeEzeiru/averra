import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/application/app-shell/page-placeholder";
import { WelcomeModal } from "@/components/application/app-shell/welcome-modal";
import { getAccount } from "@/lib/session";

export const metadata: Metadata = { title: "Commercial overview · Averra" };

/** The home page is Overview's first item, Commercial overview. A new sandbox admin's first visit opens the welcome modal. */
export default async function HomePage() {
    const account = await getAccount();
    return (
        <>
            <PagePlaceholder title="Commercial overview" />
            {account && <WelcomeModal account={account} />}
        </>
    );
}
