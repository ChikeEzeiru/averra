import type { AppIcon } from "@/components/icons";
import {
    BellIcon,
    CreditCardIcon,
    FileIcon,
    HomeIcon,
    MapIcon,
    PackageIcon,
    ReceiptCheckIcon,
    SettingsIcon,
    ToolIcon,
    UsersIcon,
} from "@/components/icons";
import { matchesRoute, sectionByHref, SIDEBAR_SECTIONS } from "./sidebar-sections";

/** A rail module: the icon tab and what it's called. Shared by the rail and the breadcrumbs. */
export type RailModule = { label: string; href: string; icon: AppIcon };

// Tab labels are the section titles from the expanded-sidebar designs.
const sectionTitle = (href: string) => SIDEBAR_SECTIONS.find((s) => s.href === href)?.title ?? href;

export const RAIL_PRIMARY: RailModule[] = [
    { label: sectionTitle("/"), href: "/", icon: HomeIcon },
    { label: sectionTitle("/customers"), href: "/customers", icon: UsersIcon },
    { label: sectionTitle("/map"), href: "/map", icon: MapIcon },
    { label: sectionTitle("/orders"), href: "/orders", icon: ReceiptCheckIcon },
    { label: sectionTitle("/inventory"), href: "/inventory", icon: PackageIcon },
    { label: sectionTitle("/payments"), href: "/payments", icon: CreditCardIcon },
    { label: sectionTitle("/reports"), href: "/reports", icon: FileIcon },
];

// Settings is deliberately the last rail button.
export const RAIL_SECONDARY: RailModule[] = [
    { label: sectionTitle("/setup"), href: "/setup", icon: ToolIcon },
    { label: "Settings", href: "/settings", icon: SettingsIcon },
];

/** Pages that aren't on the rail but still need a module for their breadcrumbs (opened from the header). */
const OFF_RAIL: RailModule[] = [{ label: "Notifications", href: "/notifications", icon: BellIcon }];

/** The module a page belongs to: its rail tab (including its section's item pages), else an off-rail module. */
export const moduleForPath = (pathname: string): RailModule | null =>
    [...RAIL_PRIMARY, ...RAIL_SECONDARY, ...OFF_RAIL].find((m) => {
        const section = sectionByHref(m.href);
        return matchesRoute(m.href, pathname) || (!!section && matchesRoute(section.base, pathname));
    }) ?? null;
