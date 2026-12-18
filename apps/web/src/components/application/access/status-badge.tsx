import type { AppIcon } from "@/components/icons";
import { AlertCircleIcon, CheckIcon, UndoIcon, XCircleIcon } from "@/components/icons";
import { cx } from "@/utils/cx";

export type RequestStatus = "submitted" | "needs_info" | "approved" | "rejected";

const STYLES: Record<RequestStatus, { label: string; icon: AppIcon; className: string }> = {
    // Figma "Badge" (244:13065): reverse-left icon, warning colours
    submitted: { label: "Pending", icon: UndoIcon, className: "border-warning-200 bg-warning-50 text-warning-700" },
    needs_info: { label: "Info requested", icon: AlertCircleIcon, className: "border-info-200 bg-info-50 text-info-700" },
    approved: { label: "Approved", icon: CheckIcon, className: "border-success-200 bg-success-50 text-success-700" },
    rejected: { label: "Rejected", icon: XCircleIcon, className: "border-danger-200 bg-danger-50 text-danger-700" },
};

/**
 * Figma "Badge": 1px border, 2px corners, 12/18 medium text with a 12px icon (6px left, 8px right
 * padding). Pass `label` to reword it (e.g. "Awaiting review"); `icon={false}` drops the icon.
 */
export const StatusBadge = ({ status, label, icon = true }: { status: RequestStatus; label?: string; icon?: boolean }) => {
    const style = STYLES[status];
    const Icon = style.icon;
    return (
        <span
            className={cx(
                "inline-flex shrink-0 items-center gap-0.5 rounded-xs border py-0.5 pr-2 text-xs/[18px] font-medium whitespace-nowrap",
                icon ? "pl-1.5" : "pl-2",
                style.className,
            )}
        >
            {icon && <Icon size={12} weight={2} className="shrink-0" />}
            {label ?? style.label}
        </span>
    );
};
