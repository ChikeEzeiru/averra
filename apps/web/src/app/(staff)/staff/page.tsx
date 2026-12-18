import type { Metadata } from "next";
import { VerificationDashboard } from "@/components/application/staff/verification-dashboard";

export const metadata: Metadata = { title: "Account verification · Averra admin" };

export default function Page() {
    return <VerificationDashboard />;
}
