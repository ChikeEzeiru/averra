"use client";

import { usePathname } from "next/navigation";
import { Fragment } from "react";
import type { ReactNode } from "react";
import { Link } from "react-aria-components";
import { Tooltip } from "@/components/base/tooltip/tooltip";
import type { AppIcon } from "@/components/icons";
import { GridIcon, HistoryIcon, UsersIcon } from "@/components/icons";
import { AccountMenu } from "@/components/application/app-shell/account-menu";
import type { Account } from "@/lib/session";
import { cx } from "@/utils/cx";

type StaffModule = { label: string; href: string; icon: AppIcon };

/** Figma "Account Verification Portal" rail: verification dashboard (grid-01) and activity (clock-rewind). Team is our addition. */
export const STAFF_MODULES: StaffModule[] = [
    { label: "Account verification", href: "/staff", icon: GridIcon },
    { label: "Activity", href: "/staff/activity", icon: HistoryIcon },
    { label: "Team", href: "/staff/team", icon: UsersIcon },
];

const isCurrent = (href: string, pathname: string) =>
    href === "/staff" ? pathname === "/staff" || pathname.startsWith("/staff/requests") : pathname === href || pathname.startsWith(`${href}/`);

const Divider = () => (
    <div className="relative h-0 w-9 shrink-0" aria-hidden>
        <img src="/brand/sidebar-divider.svg" alt="" width={36} height={1} className="absolute inset-[-1px_0_0_0] block h-px w-9 max-w-none" />
    </div>
);

const iconButton = cx(
    "flex size-10 shrink-0 cursor-pointer items-center justify-center overflow-clip rounded-xs p-2 text-fg-tertiary outline-focus-ring transition-colors duration-100 ease-linear",
    "hover:bg-neutral-100 hover:text-fg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 pressed:bg-neutral-100 aria-expanded:bg-neutral-100",
);

/**
 * The Averra team's console (/staff): the customer app's rail and body panel, with staff modules
 * only. Same look as the app shell, so staff never wonder which product they're in.
 */
export const StaffShell = ({ account, children }: { account: Account; children: ReactNode }) => {
    const pathname = usePathname();
    return (
        <div className="flex min-h-dvh bg-neutral-50">
            <aside className="sticky top-0 flex h-dvh w-16 shrink-0 flex-col justify-between overflow-clip px-3 py-2">
                <div className="flex w-full flex-col items-center gap-3">
                    <div className="flex w-full flex-col items-start overflow-clip px-2 py-3">
                        <img src="/brand/logo-mark-rail.svg" alt="Averra" width={24} height={24} className="block size-6 shrink-0" />
                    </div>
                    <Divider />
                    <nav aria-label="Primary" className="flex w-full flex-col items-center gap-4 overflow-clip py-1.5">
                        {STAFF_MODULES.map(({ label, href, icon: Icon }) => {
                            const current = isCurrent(href, pathname);
                            return (
                                <Tooltip key={href} title={label} placement="right">
                                    <Link
                                        href={href}
                                        aria-label={label}
                                        aria-current={current ? "page" : undefined}
                                        className={cx(
                                            "flex size-8 shrink-0 items-center justify-center rounded-xs p-2 text-fg-tertiary outline-focus-ring transition-colors duration-100 ease-linear",
                                            "hover:bg-neutral-100 hover:text-fg-secondary focus-visible:outline-2 focus-visible:outline-offset-2",
                                            "current:bg-white current:text-neutral-900 current:ring-1 current:ring-neutral-100 current:ring-inset",
                                        )}
                                    >
                                        <Icon size={18} className="shrink-0" />
                                    </Link>
                                </Tooltip>
                            );
                        })}
                    </nav>
                    <Divider />
                </div>
            </aside>
            <div className="min-w-0 flex-1 py-2 pr-2">
                <div className="flex h-[calc(100dvh-1rem)] flex-col overflow-clip rounded-xs bg-white">
                    <header className="flex h-13 w-full shrink-0 items-center justify-between overflow-clip px-4">
                        <p className="p-2 text-sm whitespace-nowrap text-neutral-900">Averra admin</p>
                        <div className="flex h-full shrink-0 items-center gap-3 overflow-clip p-2">
                            <AccountMenu user={account.user} triggerClassName={iconButton} staff />
                        </div>
                    </header>
                    <main className="min-h-px w-full flex-1 overflow-y-auto">{children}</main>
                </div>
            </div>
        </div>
    );
};

const Chevron = () => (
    <li aria-hidden className="flex shrink-0">
        <img src="/ui/breadcrumb-chevron.svg" alt="" width={16} height={16} className="size-4" />
    </li>
);

/** Breadcrumbs for staff sub-pages, styled like the app's (Figma 240:10542): module icon › parents › current. */
export const StaffBreadcrumbs = ({ trail, current }: { trail: { label: string; href: string }[]; current: string }) => {
    const focus = "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";
    return (
        <nav aria-label="Breadcrumb">
            <ol className="flex min-w-0 items-center gap-1">
                <li className="flex shrink-0">
                    <Link href="/staff" aria-label="Account verification" className={`flex rounded-[6px] p-1 text-neutral-400 hover:text-neutral-600 ${focus}`}>
                        <GridIcon size={16} />
                    </Link>
                </li>
                {trail.map((crumb) => (
                    <Fragment key={crumb.href}>
                        <Chevron />
                        <li className="flex shrink-0">
                            <Link
                                href={crumb.href}
                                className={`rounded-[6px] px-2 py-1 text-sm whitespace-nowrap text-neutral-400 hover:text-neutral-600 ${focus}`}
                            >
                                {crumb.label}
                            </Link>
                        </li>
                    </Fragment>
                ))}
                <Chevron />
                <li className="flex min-w-0">
                    <span
                        aria-current="page"
                        title={current}
                        className="truncate rounded-[6px] px-2 py-1 text-sm font-medium tracking-[-0.28px] whitespace-nowrap text-graphite-700 [font-feature-settings:'liga'_0]"
                    >
                        {current}
                    </span>
                </li>
            </ol>
        </nav>
    );
};
