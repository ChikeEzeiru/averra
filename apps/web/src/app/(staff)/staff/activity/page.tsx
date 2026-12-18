import type { Metadata } from "next";
import { ActivityLog } from "@/components/application/staff/activity-log";

export const metadata: Metadata = { title: "Activity · Averra admin" };

export default function Page() {
    return <ActivityLog />;
}
