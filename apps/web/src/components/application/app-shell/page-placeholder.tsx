/**
 * Temporary content for app pages that haven't been designed yet.
 * Replace a page's placeholder with its real content as each one is built.
 */
export const PagePlaceholder = ({ title }: { title: string }) => (
    <div className="flex flex-col gap-1 p-6">
        <h1 className="text-lg/[26px] font-semibold tracking-[-0.32px] text-neutral-950">{title}</h1>
        <p className="text-sm text-neutral-600">This page hasn&rsquo;t been built yet.</p>
    </div>
);
