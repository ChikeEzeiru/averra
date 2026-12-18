import { redirect } from "next/navigation";
import { StaffShell } from "@/components/application/staff/staff-shell";
import { getAccount } from "@/lib/session";

/** The Averra team's console. Only members of the internal Averra workspace get in; everyone else goes to their app. */
export default async function StaffLayout({ children }: LayoutProps<"/">) {
    const account = await getAccount();
    if (!account) redirect("/login");
    if (!account.workspace.internal) redirect("/");
    return <StaffShell account={account}>{children}</StaffShell>;
}
