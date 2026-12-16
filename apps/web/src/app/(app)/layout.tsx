import { cookies, headers } from "next/headers";
import { AppShell } from "@/components/application/app-shell/app-shell";
import { platformFromHeaders } from "@/components/application/app-shell/platform";
import { LAST_ITEMS_COOKIE, parseLastItems, SIDEBAR_COOKIE } from "@/components/application/app-shell/sidebar-cookie";

export default async function AppLayout({ children }: LayoutProps<"/">) {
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
        <AppShell initialCollapsed={initialCollapsed} initialLastItems={initialLastItems} initialPlatform={initialPlatform}>
            {children}
        </AppShell>
    );
}
