"use client";

import { useState } from "react";
import {
    Button as AriaButton,
    Dialog as AriaDialog,
    DialogTrigger as AriaDialogTrigger,
    Heading as AriaHeading,
    Link as AriaLink,
    Popover as AriaPopover,
} from "react-aria-components";
import { Tooltip } from "@/components/base/tooltip/tooltip";
import { BellIcon } from "@/components/icons";
import { cx } from "@/utils/cx";
import { PLACEHOLDER_NOTIFICATIONS, type AppNotification } from "./notifications-data";

/** A single notification row, shared by the bell panel and the /notifications page. */
export const NotificationRow = ({ notification: n, onOpen }: { notification: AppNotification; onOpen?: () => void }) => {
    const Icon = n.icon;
    return (
        <AriaLink
            href={n.href}
            onPress={onOpen}
            className={cx(
                "flex items-start gap-3 rounded-xs px-2 py-2.5 outline-focus-ring transition duration-100 ease-linear",
                "hover:bg-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2",
            )}
        >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xs bg-neutral-100 text-neutral-600">
                <Icon size={16} weight={1.5} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className={cx("text-sm", n.read ? "text-neutral-700" : "font-medium text-neutral-900")}>{n.title}</span>
                <span className="truncate text-xs text-neutral-500">{n.detail}</span>
            </span>
            <span className="flex shrink-0 items-center gap-2 pt-0.5">
                <span className="text-xs text-neutral-500">{n.time}</span>
                {/* unread dot (kept in the layout when read so times stay aligned) */}
                <span className={cx("size-1.5 rounded-full", n.read ? "bg-transparent" : "bg-graphite-600")} aria-label={n.read ? undefined : "Unread"} />
            </span>
        </AriaLink>
    );
};

/**
 * Bell in the header: opens a panel with the latest notifications, "Mark all as read",
 * and a link to the full /notifications page (the GitHub / Vercel pattern).
 */
export const NotificationsPanel = ({ triggerClassName }: { triggerClassName: string }) => {
    // Placeholder state; becomes server data once notifications exist.
    const [items, setItems] = useState(PLACEHOLDER_NOTIFICATIONS);
    const unread = items.filter((n) => !n.read).length;
    const markAllRead = () => setItems((prev) => prev.map((n) => ({ ...n, read: true })));

    return (
        <AriaDialogTrigger>
            <Tooltip title="Notifications" placement="bottom">
                <AriaButton aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} className={cx(triggerClassName, "relative")}>
                    <BellIcon size={18} />
                    {unread > 0 && <span className="absolute top-2 right-2 size-1.5 rounded-full bg-danger-500 ring-2 ring-white" aria-hidden />}
                </AriaButton>
            </Tooltip>
            <AriaPopover
                placement="bottom end"
                offset={6}
                className="w-[380px] max-w-[calc(100vw-2rem)] rounded-xs bg-white shadow-lg ring-1 ring-neutral-200 outline-none"
            >
                <AriaDialog className="flex max-h-[min(480px,70vh)] flex-col outline-none" aria-label="Notifications">
                    {({ close }) => (
                        <>
                            <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
                                <AriaHeading slot="title" className="text-sm font-semibold text-neutral-900">
                                    Notifications
                                </AriaHeading>
                                <AriaButton
                                    onPress={markAllRead}
                                    isDisabled={unread === 0}
                                    className="cursor-pointer rounded-xs text-xs text-neutral-600 outline-focus-ring hover:text-neutral-900 focus-visible:outline-2 disabled:cursor-default disabled:text-neutral-400"
                                >
                                    Mark all as read
                                </AriaButton>
                            </div>

                            <div className="min-h-0 flex-1 overflow-y-auto p-2">
                                {items.map((n) => (
                                    <NotificationRow key={n.id} notification={n} onOpen={close} />
                                ))}
                            </div>

                            <div className="border-t border-neutral-200 p-2">
                                <AriaLink
                                    href="/notifications"
                                    onPress={close}
                                    className="flex justify-center rounded-xs px-2 py-2 text-sm font-medium text-neutral-800 outline-focus-ring hover:bg-neutral-50 focus-visible:outline-2"
                                >
                                    View all notifications
                                </AriaLink>
                            </div>
                        </>
                    )}
                </AriaDialog>
            </AriaPopover>
        </AriaDialogTrigger>
    );
};

/** Full list for the /notifications page, grouped by day. */
export const NotificationsList = () => {
    const groups = (["Today", "Earlier"] as const).map((g) => ({ g, items: PLACEHOLDER_NOTIFICATIONS.filter((n) => n.group === g) }));
    return (
        <div className="flex max-w-2xl flex-col gap-6">
            {groups.map(({ g, items }) =>
                items.length ? (
                    <section key={g} className="flex flex-col gap-1">
                        <h2 className="px-2 text-xs font-medium text-neutral-500">{g}</h2>
                        {items.map((n) => (
                            <NotificationRow key={n.id} notification={n} />
                        ))}
                    </section>
                ) : null,
            )}
        </div>
    );
};
