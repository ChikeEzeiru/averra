import { forwardRef } from "react";
import type { ComponentType, RefAttributes } from "react";
import * as Blohon from "@/components/blohon-icons";
import type { IconProps } from "@/components/blohon-icons";

/**
 * Averra's icon set: Blohon Icons with the app-wide settings applied.
 * Import icons from here, not from `@/components/blohon-icons` directly, so the settings stay in one place.
 *
 * - radius 2, smoothing 0.6 (Blohon Icons default)
 * - weight 2 on the 24px grid: the same "1.5px" Untitled icons give at 18px (sidebar, header).
 *   Weight is on the 24px grid, so the drawn line is weight × size / 24. The 16px form-field icons
 *   pass weight={1.5} for a 1px line, matching the Untitled stroke 1.5 they used before.
 * - open outlines on (Blohon Icons default)
 */
export const ICON_DEFAULTS = { radius: 2, smoothing: 0.6, weight: 2, open: true } as const satisfies Partial<IconProps>;

export type AppIcon = ComponentType<IconProps & RefAttributes<SVGSVGElement>>;

const withDefaults = (Icon: AppIcon, name: string): AppIcon => {
    const Wrapped = forwardRef<SVGSVGElement, IconProps>((props, ref) => <Icon ref={ref} {...ICON_DEFAULTS} {...props} />);
    Wrapped.displayName = name;
    return Wrapped;
};

// Add icons here as the app needs them (names follow Blohon Icons: `credit-card` → CreditCardIcon).
export const AlertCircleIcon = withDefaults(Blohon.AlertCircleIcon, "AlertCircleIcon");
export const BriefcaseIcon = withDefaults(Blohon.BriefcaseIcon, "BriefcaseIcon");
export const CheckIcon = withDefaults(Blohon.CheckIcon, "CheckIcon");
export const ChevronDownIcon = withDefaults(Blohon.ChevronDownIcon, "ChevronDownIcon");
export const ClockIcon = withDefaults(Blohon.ClockIcon, "ClockIcon");
export const GlobeIcon = withDefaults(Blohon.GlobeIcon, "GlobeIcon");
export const GridIcon = withDefaults(Blohon.GridIcon, "GridIcon");
export const HistoryIcon = withDefaults(Blohon.HistoryIcon, "HistoryIcon");
export const UndoIcon = withDefaults(Blohon.UndoIcon, "UndoIcon");
export const XCircleIcon = withDefaults(Blohon.XCircleIcon, "XCircleIcon");
export const ArrowRightIcon = withDefaults(Blohon.ArrowRightIcon, "ArrowRightIcon");
export const AtSignIcon = withDefaults(Blohon.AtSignIcon, "AtSignIcon");
export const BellIcon = withDefaults(Blohon.BellIcon, "BellIcon");
export const BuildingIcon = withDefaults(Blohon.BuildingIcon, "BuildingIcon");
export const ChevronRightIcon = withDefaults(Blohon.ChevronRightIcon, "ChevronRightIcon");
export const ChevronsLeftIcon = withDefaults(Blohon.ChevronsLeftIcon, "ChevronsLeftIcon");
export const CreditCardIcon = withDefaults(Blohon.CreditCardIcon, "CreditCardIcon");
export const EyeIcon = withDefaults(Blohon.EyeIcon, "EyeIcon");
export const EyeOffIcon = withDefaults(Blohon.EyeOffIcon, "EyeOffIcon");
export const FileIcon = withDefaults(Blohon.FileIcon, "FileIcon");
export const HomeIcon = withDefaults(Blohon.HomeIcon, "HomeIcon");
export const CloseIcon = withDefaults(Blohon.CloseIcon, "CloseIcon");
export const InfoIcon = withDefaults(Blohon.InfoIcon, "InfoIcon");
export const KeyIcon = withDefaults(Blohon.KeyIcon, "KeyIcon");
export const LockIcon = withDefaults(Blohon.LockIcon, "LockIcon");
export const LogOutIcon = withDefaults(Blohon.LogOutIcon, "LogOutIcon");
export const MailIcon = withDefaults(Blohon.MailIcon, "MailIcon");
export const MapIcon = withDefaults(Blohon.MapIcon, "MapIcon");
export const PackageIcon = withDefaults(Blohon.PackageIcon, "PackageIcon");
export const ReceiptCheckIcon = withDefaults(Blohon.ReceiptCheckIcon, "ReceiptCheckIcon");
export const SearchIcon = withDefaults(Blohon.SearchIcon, "SearchIcon");
export const SettingsIcon = withDefaults(Blohon.SettingsIcon, "SettingsIcon");
export const SidebarLeftIcon = withDefaults(Blohon.SidebarLeftIcon, "SidebarLeftIcon");
export const ToolIcon = withDefaults(Blohon.ToolIcon, "ToolIcon");
export const UserCircleIcon = withDefaults(Blohon.UserCircleIcon, "UserCircleIcon");
export const PlusIcon = withDefaults(Blohon.PlusIcon, "PlusIcon");
export const UserIcon = withDefaults(Blohon.UserIcon, "UserIcon");
export const UsersIcon = withDefaults(Blohon.UsersIcon, "UsersIcon");
