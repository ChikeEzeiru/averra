import { cookies } from "next/headers";
import { AppShell } from "@/components/application/app-shell/app-shell";
import { LAST_ITEMS_COOKIE, parseLastItems, SIDEBAR_COOKIE } from "@/components/application/app-shell/sidebar-cookie";

export default async function AppLayout({ children }: LayoutProps<"/">) {
    const jar = await cookies();
    // The person's saved drawer choice, so the first paint already has the right layout.
    const saved = jar.get(SIDEBAR_COOKIE)?.value;
    const initialCollapsed = saved === "collapsed" ? true : saved === "open" ? false : null;
    // The last item visited in each section, so rail tabs reopen where the person left off.
    const initialLastItems = parseLastItems(jar.get(LAST_ITEMS_COOKIE)?.value);
    return (
        <AppShell initialCollapsed={initialCollapsed} initialLastItems={initialLastItems}>
            {children}
        </AppShell>
    );
}
