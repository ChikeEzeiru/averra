import type { Metadata } from "next";
import { PageHeader } from "@/components/application/app-shell/page-header";

export const metadata: Metadata = { title: "Full access · Averra" };

/** Placeholder: the request form and its status timeline come with the approval flow. */
export default function AccessPage() {
    return (
        <>
            <PageHeader title="Full access" />
            <div className="flex flex-col gap-2 px-8 pt-2 pb-8">
                <p className="text-sm text-neutral-600">This page hasn&rsquo;t been built yet.</p>
            </div>
        </>
    );
}
