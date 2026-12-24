"use client";

import { useMemo } from "react";
import { Autocomplete, Dialog, Header, Input, ListBox, ListBoxItem, ListBoxSection, Modal, ModalOverlay, SearchField, useFilter } from "react-aria-components";
import type { AppIcon } from "@/components/icons";
import { BellIcon, SearchIcon, SettingsIcon, UserCircleIcon } from "@/components/icons";
import { cx } from "@/utils/cx";
import { RAIL_PRIMARY, RAIL_SECONDARY } from "./rail-modules";
import type { SidebarSection } from "./sidebar-sections";
import { useSidebar } from "./sidebar-state";

/**
 * Command palette (⌘K / Ctrl+K, or the header search bar). Interim design until the Figma one lands.
 *
 * Today it searches pages: every drawer item, grouped by rail module, plus Settings, Account and
 * Notifications. Records (customers, orders, visits…) join as extra groups once there's data.
 *
 * Keyboard: type to filter, ↑/↓ to move, Enter to open, Esc clears the search, then closes.
 */

type PageEntry = { id: string; label: string; href: string; icon: AppIcon };
type PageGroup = { id: string; title: string; entries: PageEntry[] };

const moduleIcon = (href: string) => [...RAIL_PRIMARY, ...RAIL_SECONDARY].find((m) => m.href === href)?.icon ?? SearchIcon;

const pageGroups = (sections: SidebarSection[]): PageGroup[] => [
    ...sections.map((section) => ({
        id: `group:${section.href}`,
        title: section.title,
        entries: section.items.map((item) => ({ id: `page:${item.href}`, label: item.label, href: item.href, icon: moduleIcon(section.href) })),
    })),
    {
        id: "group:general",
        title: "General",
        entries: [
            { id: "page:/notifications", label: "Notifications", href: "/notifications", icon: BellIcon },
            { id: "page:/settings", label: "Settings", href: "/settings", icon: SettingsIcon },
            { id: "page:/settings/account", label: "Account settings", href: "/settings/account", icon: UserCircleIcon },
        ],
    },
];

const Keycap = ({ children }: { children: string }) => (
    <kbd className="inline-flex min-w-5 items-center justify-center rounded-xs bg-neutral-100 px-1 py-0.5 font-body text-xs text-neutral-600">{children}</kbd>
);

export const CommandPalette = ({ isOpen, onOpenChange }: { isOpen: boolean; onOpenChange: (open: boolean) => void }) => {
    const { contains } = useFilter({ sensitivity: "base" });
    const { sections } = useSidebar();
    const groups = useMemo(() => pageGroups(sections), [sections]);

    return (
        <ModalOverlay
            isOpen={isOpen}
            onOpenChange={onOpenChange}
            isDismissable
            className={cx(
                "fixed inset-0 z-50 flex items-start justify-center bg-neutral-900/20 px-4 pt-[12vh]",
                "entering:animate-in entering:fade-in entering:duration-150 exiting:animate-out exiting:fade-out exiting:duration-100",
                "motion-reduce:animate-none",
            )}
        >
            <Modal
                className={cx(
                    "w-full max-w-[720px] overflow-hidden rounded-[6px] bg-white shadow-xl ring-1 ring-neutral-200",
                    "entering:animate-in entering:zoom-in-[0.98] entering:duration-150 entering:ease-out",
                    "exiting:animate-out exiting:zoom-out-[0.98] exiting:duration-100",
                    "motion-reduce:animate-none",
                )}
            >
                <Dialog aria-label="Search" className="flex max-h-[min(560px,76vh)] flex-col outline-none">
                    <Autocomplete filter={contains}>
                        <SearchField aria-label="Search pages" autoFocus className="flex shrink-0 items-center gap-3 border-b border-neutral-200 px-4">
                            <SearchIcon size={18} className="shrink-0 text-fg-quaternary" />
                            <Input
                                placeholder="Search pages…"
                                className="h-12 min-w-0 flex-1 bg-transparent text-sm text-neutral-900 outline-none placeholder:text-neutral-500 [&::-webkit-search-cancel-button]:hidden"
                            />
                        </SearchField>

                        <ListBox
                            aria-label="Pages"
                            items={groups}
                            onAction={() => onOpenChange(false)}
                            renderEmptyState={() => <p className="px-4 py-10 text-center text-sm text-neutral-500">No pages match your search.</p>}
                            className="min-h-0 flex-1 overflow-y-auto p-2 outline-none"
                        >
                            {(group) => (
                                <ListBoxSection id={group.id} className="not-first:mt-2">
                                    <Header className="px-2 pt-1 pb-1.5 text-xs font-medium text-neutral-500">{group.title}</Header>
                                    {group.entries.map((entry) => {
                                        const Icon = entry.icon;
                                        return (
                                            <ListBoxItem
                                                key={entry.id}
                                                id={entry.id}
                                                href={entry.href}
                                                // Matches on the page name or its module ("finance" finds every Finance page).
                                                textValue={`${entry.label} ${group.title}`}
                                                className={cx(
                                                    "flex cursor-pointer items-center gap-3 rounded-xs px-2 py-2 text-sm text-neutral-900 outline-none",
                                                    "focus:bg-neutral-50 hover:bg-neutral-50",
                                                )}
                                            >
                                                <Icon size={18} className="shrink-0 text-neutral-500" />
                                                <span className="min-w-0 flex-1 truncate tracking-[-0.28px]">{entry.label}</span>
                                            </ListBoxItem>
                                        );
                                    })}
                                </ListBoxSection>
                            )}
                        </ListBox>
                    </Autocomplete>

                    <footer className="flex shrink-0 items-center gap-4 border-t border-neutral-200 px-4 py-2 text-xs text-neutral-500">
                        <span className="flex items-center gap-1.5">
                            <Keycap>↑</Keycap>
                            <Keycap>↓</Keycap>
                            Move
                        </span>
                        <span className="flex items-center gap-1.5">
                            <Keycap>↵</Keycap>
                            Open
                        </span>
                        <span className="flex items-center gap-1.5">
                            <Keycap>Esc</Keycap>
                            Close
                        </span>
                    </footer>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
};
