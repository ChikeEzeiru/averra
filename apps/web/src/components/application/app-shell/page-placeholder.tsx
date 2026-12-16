import { PageHeader } from "./page-header";

/**
 * Temporary content for app pages that haven't been designed yet: the shared page header
 * (breadcrumbs + title) and a note. Replace the body with real content as each page is built.
 */
export const PagePlaceholder = ({ title }: { title: string }) => (
    <>
        <PageHeader title={title} />
        <div className="px-8 pt-2 pb-8">
            <p className="text-sm text-neutral-600">This page hasn&rsquo;t been built yet.</p>
        </div>
    </>
);
