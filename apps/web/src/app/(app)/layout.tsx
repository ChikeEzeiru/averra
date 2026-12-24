import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/application/app-shell/app-shell";
import { platformFromHeaders } from "@/components/application/app-shell/platform";
import { LAST_ITEMS_COOKIE, parseLastItems, parseSidebarChoice, SIDEBAR_COOKIE } from "@/components/application/app-shell/sidebar-cookie";
import { ARRIVE_COOKIE } from "@/components/application/auth/arrival";
import { getAccount } from "@/lib/session";

export default async function AppLayout({ children }: LayoutProps<"/">) {
    // Signed-out visitors (or an expired session) go to the login page.
    const account = await getAccount();
    if (!account) redirect("/login");
    // The Averra team works in /staff, never inside a customer app.
    if (account.workspace.internal) redirect("/staff");

    const jar = await cookies();
    // The person's saved drawer choice, so the first paint already has the right layout.
    const initialCollapsed = parseSidebarChoice(jar.get(SIDEBAR_COOKIE)?.value, account.user.id);
    // The last item visited in each section, so rail tabs reopen where the person left off.
    const initialLastItems = parseLastItems(jar.get(LAST_ITEMS_COOKIE)?.value, account.user.id);
    // Mac or not, from the request, so shortcut labels (⌘K vs Ctrl+K) are right on first paint.
    const head = await headers();
    const initialPlatform = platformFromHeaders(head.get("sec-ch-ua-platform"), head.get("user-agent"));
    return (
        <AppShell
            account={account}
            initialCollapsed={initialCollapsed}
            initialLastItems={initialLastItems}
            initialPlatform={initialPlatform}
            arriving={jar.has(ARRIVE_COOKIE)}
        >
            {children}
        </AppShell>
    );
}
