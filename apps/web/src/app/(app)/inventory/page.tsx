import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/application/app-shell/page-placeholder";

export const metadata: Metadata = { title: "Inventory · Averra" };

export default function InventoryPage() {
    return <PagePlaceholder title="Inventory" />;
}
