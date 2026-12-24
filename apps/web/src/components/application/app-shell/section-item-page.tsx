import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PagePlaceholder } from "./page-placeholder";
import { getAccount } from "@/lib/session";
import { findItem, sectionsFor } from "./sidebar-sections";

/** The item, if this workspace has it (distributor pages don't exist for a company without distributors). */
const findForWorkspace = async (base: string, item: string) => findItem(base, item, sectionsFor((await getAccount())?.workspace.distributorsEnabled ?? true));

/**
 * Shared pieces for each section's [item] route (e.g. /customers/outlets).
 * Only the items listed in sidebar-sections.ts exist; any other slug is a 404.
 */
export const itemMetadata =
    (base: string) =>
    async ({ params }: { params: Promise<{ item: string }> }): Promise<Metadata> => {
        const found = await findForWorkspace(base, (await params).item);
        return { title: found ? `${found.item.label} · Averra` : "Averra" };
    };

export const itemPage = (base: string) =>
    async function SectionItemPage({ params }: { params: Promise<{ item: string }> }) {
        const found = await findForWorkspace(base, (await params).item);
        if (!found) notFound();
        // An item that lives somewhere else (Commercial overview is the home page) redirects there.
        if (found.item.href !== found.item.slugPath) redirect(found.item.href);
        return <PagePlaceholder title={found.item.label} />;
    };
