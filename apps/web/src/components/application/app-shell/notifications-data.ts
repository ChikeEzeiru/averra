import type { AppIcon } from "@/components/icons";
import { CreditCardIcon, MapIcon, PackageIcon, ReceiptCheckIcon, UsersIcon } from "@/components/icons";

/**
 * PLACEHOLDER notifications so the panel and /notifications page have something to show.
 * Replace with real data from the API once notifications exist.
 */
export type AppNotification = {
    id: string;
    icon: AppIcon;
    title: string;
    detail: string;
    /** Display time, e.g. "2m ago". */
    time: string;
    group: "Today" | "Earlier";
    read: boolean;
    href: string;
};

export const PLACEHOLDER_NOTIFICATIONS: AppNotification[] = [
    { id: "n1", icon: ReceiptCheckIcon, title: "New order from Northwind Foods", detail: "Order #1042 · 24 items", time: "2m ago", group: "Today", read: false, href: "/orders" },
    { id: "n2", icon: MapIcon, title: "Elsa started the Ikeja route", detail: "6 stores planned for today", time: "1h ago", group: "Today", read: false, href: "/map" },
    { id: "n3", icon: CreditCardIcon, title: "Payment received", detail: "₦145,000 from Lekki Mart", time: "3h ago", group: "Today", read: true, href: "/payments" },
    { id: "n4", icon: PackageIcon, title: "Low stock at Lekki warehouse", detail: "3 products below their reorder level", time: "Yesterday", group: "Earlier", read: true, href: "/inventory" },
    { id: "n5", icon: UsersIcon, title: "2 new customers added", detail: "Added by your field team", time: "Mon", group: "Earlier", read: true, href: "/customers" },
];
