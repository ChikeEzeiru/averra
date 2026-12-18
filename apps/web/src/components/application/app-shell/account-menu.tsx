"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import {
    Button as AriaButton,
    Header as AriaHeader,
    Menu as AriaMenu,
    MenuItem as AriaMenuItem,
    MenuSection as AriaMenuSection,
    MenuTrigger as AriaMenuTrigger,
    Popover as AriaPopover,
    Separator as AriaSeparator,
} from "react-aria-components";
import { Tooltip } from "@/components/base/tooltip/tooltip";
import type { AppIcon } from "@/components/icons";
import { BuildingIcon, LogOutIcon, UserCircleIcon, UserIcon } from "@/components/icons";
import { WORKSPACE_KEY } from "@/components/application/auth/storage-keys";
import { apiPost } from "@/lib/api";
import type { Account } from "@/lib/session";

const Item = ({ href, onAction, icon: Icon, children }: { href?: string; onAction?: () => void; icon: AppIcon; children: ReactNode }) => (
    <AriaMenuItem
        href={href}
        onAction={onAction}
        className="flex cursor-pointer items-center gap-2 rounded-xs px-2 py-1.5 text-sm text-neutral-800 outline-none data-focused:bg-neutral-100"
    >
        <Icon size={16} weight={1.5} className="shrink-0 text-neutral-500" />
        {children}
    </AriaMenuItem>
);

/**
 * Avatar in the header: a menu (the Linear / Vercel / Stripe pattern) with who's signed in,
 * personal account settings, workspace settings, and log out.
 */
export const AccountMenu = ({ user, triggerClassName, staff = false }: { user: Account["user"]; triggerClassName: string; staff?: boolean }) => {
    const router = useRouter();
    const logOut = async () => {
        await apiPost("/api/sign-out");
        // Nothing from this person's visit should greet whoever uses this browser next.
        window.localStorage.removeItem(WORKSPACE_KEY);
        router.replace("/login");
        router.refresh();
    };

    return (
        <AriaMenuTrigger>
            <Tooltip title="Account" placement="bottom">
                <AriaButton aria-label="Account" className={triggerClassName}>
                    <UserCircleIcon size={18} />
                </AriaButton>
            </Tooltip>
            <AriaPopover placement="bottom end" offset={6} className="w-60 rounded-xs bg-white p-1 shadow-lg ring-1 ring-neutral-200 outline-none">
                <AriaMenu className="outline-none" aria-label="Account">
                    <AriaMenuSection>
                        <AriaHeader className="flex flex-col gap-0.5 px-2 pt-1.5 pb-2">
                            <span className="text-sm font-medium text-neutral-900">{user.name}</span>
                            <span className="truncate text-xs text-neutral-500">{user.email}</span>
                        </AriaHeader>
                    </AriaMenuSection>
                    {/* Staff have no workspace settings: they only use /staff */}
                    {!staff && (
                        <>
                            <AriaSeparator className="my-1 h-px bg-neutral-200" />
                            <AriaMenuSection>
                                <Item href="/settings/account" icon={UserIcon}>
                                    Account settings
                                </Item>
                                <Item href="/settings" icon={BuildingIcon}>
                                    Workspace settings
                                </Item>
                            </AriaMenuSection>
                        </>
                    )}
                    <AriaSeparator className="my-1 h-px bg-neutral-200" />
                    <AriaMenuSection>
                        <Item onAction={logOut} icon={LogOutIcon}>
                            Log out
                        </Item>
                    </AriaMenuSection>
                </AriaMenu>
            </AriaPopover>
        </AriaMenuTrigger>
    );
};
