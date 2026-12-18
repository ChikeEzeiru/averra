import type { Metadata } from "next";
import { VerifyRequest } from "@/components/application/staff/verify-request";

export const metadata: Metadata = { title: "Verify account · Averra admin" };

export default async function Page({ params }: PageProps<"/staff/requests/[id]">) {
    const { id } = await params;
    return <VerifyRequest id={id} />;
}
