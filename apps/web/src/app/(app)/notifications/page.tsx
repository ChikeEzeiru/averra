import type { Metadata } from "next";
import { NotificationsList } from "@/components/application/app-shell/notifications-panel";

export const metadata: Metadata = { title: "Notifications · Averra" };

export default function NotificationsPage() {
    return (
        <div className="flex flex-col gap-6 p-6">
            <div className="flex flex-col gap-1">
                <h1 className="text-lg/[26px] font-semibold tracking-[-0.32px] text-neutral-950">Notifications</h1>
                <p className="text-sm text-neutral-600">Everything that&rsquo;s happened across your workspace. (Sample notifications for now.)</p>
            </div>
            <NotificationsList />
        </div>
    );
}
