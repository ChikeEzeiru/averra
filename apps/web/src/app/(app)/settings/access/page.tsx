import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccessPage } from "@/components/application/access/access-page";
import { getAccount } from "@/lib/session";

export const metadata: Metadata = { title: "Full access · Averra" };

/** Ask the Averra team to approve the workspace (sandbox → live), and follow the request. */
export default async function Page() {
    const account = await getAccount();
    if (!account) redirect("/login");
    return <AccessPage workspaceName={account.workspace.name} live={account.workspace.mode === "production"} />;
}
