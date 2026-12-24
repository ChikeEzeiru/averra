import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAccount } from "@/lib/session";
import { LAST_ITEMS_COOKIE, parseLastItems, sectionLanding } from "./sidebar-cookie";
import { sectionsFor } from "./sidebar-sections";

/**
 * A section's bare URL (e.g. /customers) has no page of its own: it opens the item the person
 * last visited there, else the section's first item.
 */
export async function redirectToSectionLanding(sectionHref: string): Promise<never> {
    const account = await getAccount();
    if (!account) redirect("/login");
    const lastItems = parseLastItems((await cookies()).get(LAST_ITEMS_COOKIE)?.value, account.user.id);
    redirect(sectionLanding(sectionHref, lastItems, sectionsFor(account.workspace.distributorsEnabled)));
}
