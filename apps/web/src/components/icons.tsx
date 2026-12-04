import { forwardRef } from "react";
import type { ComponentType, RefAttributes } from "react";
import * as Lab from "@/components/icon-lab";
import type { IconProps } from "@/components/icon-lab";

/**
 * Averra's icon set: Icon Lab icons with the app-wide settings applied.
 * Import icons from here, not from `@/components/icon-lab` directly, so the settings stay in one place.
 *
 * - radius 2, smoothing 0.6 (Icon Lab default)
 * - weight 2 on the 24px grid: the same "1.5px" Untitled icons give at 18px (sidebar, header).
 *   Weight is on the 24px grid, so the drawn line is weight × size / 24. The 16px form-field icons
 *   pass weight={1.5} for a 1px line, matching the Untitled stroke 1.5 they used before.
 * - open outlines on (Icon Lab default)
 */
export const ICON_DEFAULTS = { radius: 2, smoothing: 0.6, weight: 2, open: true } as const satisfies Partial<IconProps>;

export type AppIcon = ComponentType<IconProps & RefAttributes<SVGSVGElement>>;

const withDefaults = (Icon: AppIcon, name: string): AppIcon => {
    const Wrapped = forwardRef<SVGSVGElement, IconProps>((props, ref) => <Icon ref={ref} {...ICON_DEFAULTS} {...props} />);
    Wrapped.displayName = name;
    return Wrapped;
};

// Add icons here as the app needs them (names follow Icon Lab: `credit-card` → CreditCardIcon).
export const ArrowRightIcon = withDefaults(Lab.ArrowRightIcon, "ArrowRightIcon");
export const BellIcon = withDefaults(Lab.BellIcon, "BellIcon");
export const BuildingIcon = withDefaults(Lab.BuildingIcon, "BuildingIcon");
export const CreditCardIcon = withDefaults(Lab.CreditCardIcon, "CreditCardIcon");
export const FileIcon = withDefaults(Lab.FileIcon, "FileIcon");
export const HomeIcon = withDefaults(Lab.HomeIcon, "HomeIcon");
export const LockIcon = withDefaults(Lab.LockIcon, "LockIcon");
export const MailIcon = withDefaults(Lab.MailIcon, "MailIcon");
export const MapIcon = withDefaults(Lab.MapIcon, "MapIcon");
export const PackageIcon = withDefaults(Lab.PackageIcon, "PackageIcon");
export const ReceiptCheckIcon = withDefaults(Lab.ReceiptCheckIcon, "ReceiptCheckIcon");
export const SearchIcon = withDefaults(Lab.SearchIcon, "SearchIcon");
export const SettingsIcon = withDefaults(Lab.SettingsIcon, "SettingsIcon");
export const ToolIcon = withDefaults(Lab.ToolIcon, "ToolIcon");
export const UserCircleIcon = withDefaults(Lab.UserCircleIcon, "UserCircleIcon");
export const UserIcon = withDefaults(Lab.UserIcon, "UserIcon");
export const UsersIcon = withDefaults(Lab.UsersIcon, "UsersIcon");
