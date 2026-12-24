import { forwardRef } from "react";
import type { ComponentType, RefAttributes } from "react";
import * as Blohon from "@/components/blohon-icons";
import type { IconProps } from "@/components/blohon-icons";
import { CatalogueIcon as PresetCatalogue } from "@/components/blohon-icons/preset/icons/catalogue";
import { EyeLockIcon as PresetEyeLock } from "@/components/blohon-icons/preset/icons/eye-lock";
import { HierarchyIcon as PresetHierarchy } from "@/components/blohon-icons/preset/icons/hierarchy";
import { Movements2Icon as PresetMovements } from "@/components/blohon-icons/preset/icons/movements-2";
import { ReturnsIcon as PresetReturns } from "@/components/blohon-icons/preset/icons/returns";
import { StockLocation2Icon as PresetStockLocation } from "@/components/blohon-icons/preset/icons/stock-location-2";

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
export const LoaderIcon = withDefaults(Blohon.LoaderIcon, "LoaderIcon");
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

// Context drawer items (sidebar-sections.ts)
export const BarChartIcon = withDefaults(Blohon.BarChartIcon, "BarChartIcon");
export const ExceptionsIcon = withDefaults(Blohon.ExceptionsIcon, "ExceptionsIcon");
export const DistributorIcon = withDefaults(Blohon.DistributorIcon, "DistributorIcon");
export const StoreIcon = withDefaults(Blohon.StoreIcon, "StoreIcon");
export const TerritoriesIcon = withDefaults(Blohon.TerritoriesIcon, "TerritoriesIcon");
export const TargetIcon = withDefaults(Blohon.TargetIcon, "TargetIcon");
export const RepresentativesIcon = withDefaults(Blohon.RepresentativesIcon, "RepresentativesIcon");
export const ScheduleIcon = withDefaults(Blohon.ScheduleIcon, "ScheduleIcon");
export const VisitActivityIcon = withDefaults(Blohon.VisitActivityIcon, "VisitActivityIcon");
export const SalesIcon = withDefaults(Blohon.SalesIcon, "SalesIcon");
export const OrdersIcon = withDefaults(Blohon.OrdersIcon, "OrdersIcon");
export const DeliveryIcon = withDefaults(Blohon.DeliveryIcon, "DeliveryIcon");
export const CountsIcon = withDefaults(Blohon.CountsIcon, "CountsIcon");
export const AdjustmentsIcon = withDefaults(Blohon.AdjustmentsIcon, "AdjustmentsIcon");
export const ReceivablesIcon = withDefaults(Blohon.ReceivablesIcon, "ReceivablesIcon");
export const PaymentRecordsIcon = withDefaults(Blohon.PaymentRecordsIcon, "PaymentRecordsIcon");
export const LibraryIcon = withDefaults(Blohon.LibraryIcon, "LibraryIcon");
export const BookmarkIcon = withDefaults(Blohon.BookmarkIcon, "BookmarkIcon");
export const ExportIcon = withDefaults(Blohon.ExportIcon, "ExportIcon");
export const AiReportIcon = withDefaults(Blohon.AiReportIcon, "AiReportIcon");
export const RolesIcon = withDefaults(Blohon.RolesIcon, "RolesIcon");
export const WorkflowIcon = withDefaults(Blohon.WorkflowIcon, "WorkflowIcon");
export const IntegrationsIcon = withDefaults(Blohon.IntegrationsIcon, "IntegrationsIcon");
export const AuditIcon = withDefaults(Blohon.AuditIcon, "AuditIcon");

// Newer icons from the Blohon "averra" preset export (blohon-icons/preset). Averra's settings are already drawn in,
// so they skip withDefaults; they only take size, color, title and weight 2 or 1.5.
export const CatalogueIcon = PresetCatalogue as AppIcon;
export const EyeLockIcon = PresetEyeLock as AppIcon;
export const HierarchyIcon = PresetHierarchy as AppIcon;
export const MovementsIcon = PresetMovements as AppIcon;
export const ReturnsIcon = PresetReturns as AppIcon;
export const StockLocationIcon = PresetStockLocation as AppIcon;
