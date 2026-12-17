"use client";

import { useRef, useState } from "react";
import { Button as AriaButton } from "react-aria-components";
import { SearchIcon } from "@/components/icons";
import type { Account } from "@/lib/session";
import { cx } from "@/utils/cx";
import { AccountMenu } from "./account-menu";
import { CommandPalette } from "./command-palette";
import { NotificationsPanel } from "./notifications-panel";
import { useAriaKeyshortcuts, useShortcut, useShortcutLabel } from "./shortcuts";

const iconButton = cx(
    "flex size-10 shrink-0 cursor-pointer items-center justify-center overflow-clip rounded-xs p-2 text-fg-tertiary outline-focus-ring transition duration-100 ease-linear",
    "hover:bg-neutral-100 hover:text-fg-secondary focus-visible:outline-2 focus-visible:outline-offset-2",
    // while its panel or menu is open
    "pressed:bg-neutral-100 aria-expanded:bg-neutral-100 aria-expanded:text-fg-secondary",
);

export const Header = ({ account }: { account: Account }) => {
    const searchRef = useRef<HTMLButtonElement>(null);
    const searchKeys = useShortcutLabel("K");
    const [searchOpen, setSearchOpen] = useState(false);
    // ⌘K (Mac) or Ctrl+K (Windows / Linux) opens search from anywhere; pressing it again closes it.
    useShortcut("k", "KeyK", () => setSearchOpen((open) => !open));
    useAriaKeyshortcuts(searchRef, searchKeys.aria);

    return (
        <header className="flex h-13 w-full shrink-0 items-center justify-between overflow-clip px-4">
            {/* Client context */}
            <div className="flex h-full shrink-0 items-center gap-5 overflow-clip p-2">
                {/* Company logo placeholder from the design */}
                <div className="size-6 shrink-0 rounded-xs bg-[#d9d9d9]" aria-hidden />
                <p className="text-sm whitespace-nowrap text-neutral-900">{account.workspace.name}</p>
            </div>

            {/* App-wide search: opens the command palette */}
            <AriaButton
                ref={searchRef}
                aria-haspopup="dialog"
                onPress={() => setSearchOpen(true)}
                className="flex h-full shrink-0 cursor-pointer items-center gap-3 overflow-clip rounded-xs p-2 outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2"
            >
                <SearchIcon size={18} className="shrink-0 text-fg-quaternary" />
                <span className="text-sm whitespace-nowrap text-neutral-500">Search customers, orders, visits, etc</span>
                <kbd className="flex shrink-0 items-start overflow-clip rounded-xs bg-neutral-200 px-1.5 py-0.5 font-body text-xs text-[#525252]">
                    {searchKeys.keys.join(" ")}
                </kbd>
            </AriaButton>

            {/* Profile & other actions */}
            <div className="flex h-full shrink-0 items-center gap-3 overflow-clip p-2">
                <NotificationsPanel triggerClassName={iconButton} />
                <AccountMenu user={account.user} triggerClassName={iconButton} />
            </div>
            <CommandPalette isOpen={searchOpen} onOpenChange={setSearchOpen} />
        </header>
    );
};
