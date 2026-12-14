import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/application/app-shell/page-placeholder";

export const metadata: Metadata = { title: "Payments · Averra" };

export default function PaymentsPage() {
    return <PagePlaceholder title="Payments" />;
}
