import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/application/app-shell/page-placeholder";

export const metadata: Metadata = { title: "Orders · Averra" };

export default function OrdersPage() {
    return <PagePlaceholder title="Orders" />;
}
