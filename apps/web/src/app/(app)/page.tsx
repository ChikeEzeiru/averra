import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/application/app-shell/page-placeholder";

export const metadata: Metadata = { title: "Commercial overview · Averra" };

/** The home page is Overview's first item, Commercial overview. */
export default function HomePage() {
    return <PagePlaceholder title="Commercial overview" />;
}
