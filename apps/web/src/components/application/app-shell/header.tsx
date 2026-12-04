"use client";

import { Button as AriaButton } from "react-aria-components";
import { Tooltip } from "@/components/base/tooltip/tooltip";
import { BellIcon, SearchIcon, UserCircleIcon } from "@/components/icons";
import { cx } from "@/utils/cx";

const iconButton = cx(
    "flex size-10 shrink-0 cursor-pointer items-center justify-center overflow-clip rounded-xs p-2 text-fg-tertiary outline-focus-ring transition duration-100 ease-linear",
    "hover:bg-neutral-100 hover:text-fg-secondary focus-visible:outline-2 focus-visible:outline-offset-2",
);

export const Header = ({ companyName = "Company Name" }: { companyName?: string }) => (
    <header className="flex h-13 w-full shrink-0 items-center justify-between overflow-clip px-4">
        {/* Client context */}
        <div className="flex h-full shrink-0 items-center gap-5 overflow-clip p-2">
            {/* Company logo placeholder from the design */}
            <div className="size-6 shrink-0 rounded-xs bg-[#d9d9d9]" aria-hidden />
            <p className="text-sm whitespace-nowrap text-neutral-900">{companyName}</p>
        </div>

        {/* App-wide search (opens the command palette once it exists) */}
        <AriaButton
            aria-keyshortcuts="Meta+K"
            className="flex h-full shrink-0 cursor-pointer items-center gap-3 overflow-clip rounded-xs p-2 outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
            <SearchIcon size={18} className="shrink-0 text-fg-quaternary" />
            <span className="text-sm whitespace-nowrap text-neutral-500">Search customers, orders, visits, etc</span>
            <kbd className="flex shrink-0 items-start overflow-clip rounded-xs bg-neutral-200 px-1.5 py-0.5 font-body text-xs text-[#525252]">⌘ K</kbd>
        </AriaButton>

        {/* Profile & other actions */}
        <div className="flex h-full shrink-0 items-center gap-3 overflow-clip p-2">
            <Tooltip title="Notifications" placement="bottom">
                <AriaButton aria-label="Notifications" className={iconButton}>
                    <BellIcon size={18} />
                </AriaButton>
            </Tooltip>
            <Tooltip title="Account" placement="bottom">
                <AriaButton aria-label="Account" className={iconButton}>
                    <UserCircleIcon size={18} />
                </AriaButton>
            </Tooltip>
        </div>
    </header>
);
