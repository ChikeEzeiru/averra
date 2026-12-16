import type { Metadata } from "next";
import { NotificationsList } from "@/components/application/app-shell/notifications-panel";
import { PageHeader } from "@/components/application/app-shell/page-header";

export const metadata: Metadata = { title: "Notifications · Averra" };

export default function NotificationsPage() {
    return (
        <>
            <PageHeader title="Notifications" />
            <div className="flex flex-col gap-6 px-8 pt-2 pb-8">
                <p className="text-sm text-neutral-600">Everything that&rsquo;s happened across your workspace. (Sample notifications for now.)</p>
                <NotificationsList />
            </div>
        </>
    );
}
