import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WorkflowSettings } from "@/components/application/setup/workflow-settings";
import { getAccount } from "@/lib/session";

export const metadata: Metadata = { title: "Workflow settings · Averra" };

export default async function WorkflowSettingsPage() {
    const account = await getAccount();
    if (!account) redirect("/login");
    return <WorkflowSettings distributorsEnabled={account.workspace.distributorsEnabled} canEdit={account.user.role === "admin"} />;
}
