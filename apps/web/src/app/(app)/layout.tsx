import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/application/app-shell/app-shell";
import { platformFromHeaders } from "@/components/application/app-shell/platform";
import { LAST_ITEMS_COOKIE, parseLastItems, SIDEBAR_COOKIE } from "@/components/application/app-shell/sidebar-cookie";
import { getAccount } from "@/lib/session";

export default async function AppLayout({ children }: LayoutProps<"/">) {
    // Signed-out visitors (or an expired session) go to the login page.
    const account = await getAccount();
    if (!account) redirect("/login");

    const jar = await cookies();
    // The person's saved drawer choice, so the first paint already has the right layout.
    const saved = jar.get(SIDEBAR_COOKIE)?.value;
    const initialCollapsed = saved === "collapsed" ? true : saved === "open" ? false : null;
    // The last item visited in each section, so rail tabs reopen where the person left off.
    const initialLastItems = parseLastItems(jar.get(LAST_ITEMS_COOKIE)?.value);
    // Mac or not, from the request, so shortcut labels (⌘K vs Ctrl+K) are right on first paint.
    const head = await headers();
    const initialPlatform = platformFromHeaders(head.get("sec-ch-ua-platform"), head.get("user-agent"));
    return (
        <AppShell account={account} initialCollapsed={initialCollapsed} initialLastItems={initialLastItems} initialPlatform={initialPlatform}>
            {children}
        </AppShell>
    );
}
