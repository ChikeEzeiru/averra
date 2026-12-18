"use client";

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
import { BuildingIcon, LockIcon, UsersIcon } from "@/components/icons";
import type { Account } from "@/lib/session";
import { cx } from "@/utils/cx";
import { ACCESS_HREF } from "./sandbox-banner";

/** Words that say what kind of company it is rather than which one, so they don't make good initials. */
const FILLER = new Set([
    "the",
    "and",
    "&",
    "of",
    "ltd",
    "limited",
    "plc",
    "llc",
    "llp",
    "inc",
    "co",
    "company",
    "corp",
    "corporation",
    "group",
    "nig",
    "nigeria",
]);

const firstGrapheme = (word: string) => new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(word)[Symbol.iterator]().next().value?.segment ?? "";
const firstGraphemes = (word: string, n: number) =>
    Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(word), (s) => s.segment)
        .slice(0, n)
        .join("");

/**
 * Two letters for a workspace: the first letters of its first two words, or the first two letters
 * of a one-word name. Legal suffixes and filler words are skipped ("Test Foods Ltd" → TF,
 * "The Coca-Cola Company" → CC, "Northwind" → NO).
 */
export const workspaceInitials = (name: string) => {
    const words = name.split(/[\s\-–—_/.,]+/).filter(Boolean);
    const meaningful = words.filter((w) => !FILLER.has(w.toLowerCase()));
    const use = meaningful.length > 0 ? meaningful : words;
    if (use.length === 0) return "?";
    const letters = use.length === 1 ? firstGraphemes(use[0], 2) : firstGrapheme(use[0]) + firstGrapheme(use[1]);
    return letters.toLocaleUpperCase();
};

/**
 * Badge colours. Each background is checked against the text colour (#1c2322) for WCAG AA:
 * every pair is 9.4:1 or better, well above 4.5:1 for 13.5px text.
 */
const BADGE_COLOURS = ["#a7c9ff", "#b8e3c6", "#ffd3a8", "#f5c2d4", "#d4c8f5", "#a8e0e6", "#f2e29b", "#c9d6cf"];

/** Picked from the workspace's id, so a workspace keeps its colour on every visit and device. */
const badgeColour = (id: string) => {
    let hash = 0;
    for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return BADGE_COLOURS[hash % BADGE_COLOURS.length];
};

const WorkspaceBadge = ({ workspace, className }: { workspace: Account["workspace"]; className?: string }) => (
    <span
        aria-hidden
        className={cx("flex size-8 shrink-0 items-center justify-center rounded-xs text-sm text-[#1c2322]", className)}
        style={{ backgroundColor: badgeColour(workspace.id) }}
    >
        {workspaceInitials(workspace.name)}
    </span>
);

const ACCESS_LABEL: Record<NonNullable<Account["workspace"]["access"]> | "none", string> = {
    none: "Sandbox · demo data",
    submitted: "Sandbox · full access under review",
    needs_info: "Sandbox · more details requested",
    rejected: "Sandbox · full access declined",
    approved: "Full access",
};

const Item = ({ href, icon: Icon, children }: { href: string; icon: AppIcon; children: ReactNode }) => (
    <AriaMenuItem
        href={href}
        className="flex cursor-pointer items-center gap-2 rounded-xs px-2 py-1.5 text-sm text-neutral-800 outline-none data-focused:bg-neutral-100"
    >
        <Icon size={16} weight={1.5} className="shrink-0 text-neutral-500" />
        {children}
    </AriaMenuItem>
);

/**
 * Workspace badge in the header (Figma "Search and Context header", 258:15600): the company's
 * initials on a colour of its own. Opens a menu about the workspace (not the person): its access
 * state and where to manage it. Personal items stay in the account menu.
 */
export const WorkspaceMenu = ({ workspace }: { workspace: Account["workspace"] }) => {
    const status = workspace.mode === "production" ? ACCESS_LABEL.approved : ACCESS_LABEL[workspace.access ?? "none"];

    return (
        <AriaMenuTrigger>
            <Tooltip title={workspace.name} placement="bottom">
                <AriaButton
                    aria-label={`Workspace: ${workspace.name}`}
                    className="flex shrink-0 cursor-pointer rounded-xs outline-focus-ring transition-[filter] duration-100 ease-linear hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 aria-expanded:brightness-95"
                >
                    <WorkspaceBadge workspace={workspace} />
                </AriaButton>
            </Tooltip>
            <AriaPopover placement="bottom end" offset={6} className="w-64 rounded-xs bg-white p-1 shadow-lg ring-1 ring-neutral-200 outline-none">
                <AriaMenu className="outline-none" aria-label="Workspace">
                    <AriaMenuSection>
                        <AriaHeader className="flex items-center gap-2.5 px-2 pt-1.5 pb-2">
                            <WorkspaceBadge workspace={workspace} />
                            <span className="flex min-w-0 flex-col gap-0.5">
                                <span title={workspace.name} className="truncate text-sm font-medium text-neutral-900">
                                    {workspace.name}
                                </span>
                                <span className="truncate text-xs text-neutral-500">{status}</span>
                            </span>
                        </AriaHeader>
                    </AriaMenuSection>
                    <AriaSeparator className="my-1 h-px bg-neutral-200" />
                    <AriaMenuSection>
                        <Item href="/settings" icon={BuildingIcon}>
                            Workspace settings
                        </Item>
                        <Item href="/setup/users" icon={UsersIcon}>
                            Users
                        </Item>
                        {workspace.mode === "sandbox" && (
                            <Item href={ACCESS_HREF} icon={LockIcon}>
                                Full access
                            </Item>
                        )}
                    </AriaMenuSection>
                </AriaMenu>
            </AriaPopover>
        </AriaMenuTrigger>
    );
};
