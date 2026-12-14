import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/application/app-shell/page-placeholder";

export const metadata: Metadata = { title: "Customers · Averra" };

export default function CustomersPage() {
    return <PagePlaceholder title="Customers" />;
}
