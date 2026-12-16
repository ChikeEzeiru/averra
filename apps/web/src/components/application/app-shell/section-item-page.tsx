import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PagePlaceholder } from "./page-placeholder";
import { findItem } from "./sidebar-sections";

/**
 * Shared pieces for each section's [item] route (e.g. /customers/outlets).
 * Only the items listed in sidebar-sections.ts exist; any other slug is a 404.
 */
export const itemMetadata =
    (base: string) =>
    async ({ params }: { params: Promise<{ item: string }> }): Promise<Metadata> => {
        const found = findItem(base, (await params).item);
        return { title: found ? `${found.item.label} · Averra` : "Averra" };
    };

export const itemPage =
    (base: string) =>
    async function SectionItemPage({ params }: { params: Promise<{ item: string }> }) {
        const found = findItem(base, (await params).item);
        if (!found) notFound();
        // An item that lives somewhere else (Commercial overview is the home page) redirects there.
        if (found.item.href !== found.item.slugPath) redirect(found.item.href);
        return <PagePlaceholder title={found.item.label} />;
    };
