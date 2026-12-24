import Link from "next/link";
import { InfoIcon } from "@/components/icons";
import { cx } from "@/utils/cx";

import type { Account } from "@/lib/session";

/** Where a sandbox workspace stands with the Averra team. (Approved workspaces leave the sandbox, so have no banner.) */
export type AccessStatus = "not_requested" | "under_review" | "needs_info" | "rejected";

/** The banner state for the workspace's request (null: not sent yet). */
export const accessStatusFor = (access: Account["workspace"]["access"]): AccessStatus =>
    access === "submitted" ? "under_review" : access === "needs_info" ? "needs_info" : access === "rejected" ? "rejected" : "not_requested";

/** The page for requesting, checking and updating full access. */
export const ACCESS_HREF = "/settings/access";

/**
 * Figma "App Shell - With warning toast" (245:13154) and "With info toast" (247:13552).
 * Warning tone while the workspace is waiting on the customer or the review; info tone when the
 * Averra team has asked for more details; danger tone once the request has been declined.
 */
const STATES: Record<AccessStatus, { tone: "warning" | "info" | "danger"; message: string; action: string }> = {
    not_requested: { tone: "warning", message: "SANDBOX: You are viewing demo data until your workspace is approved.", action: "Request Full Access" },
    under_review: {
        tone: "warning",
        message: "SANDBOX: We're reviewing your request. Expect a reply within 24–48 business hours.",
        action: "View Request",
    },
    needs_info: { tone: "info", message: "SANDBOX: The Averra team needs a few more details to approve your workspace.", action: "Update Request" },
    rejected: { tone: "danger", message: "SANDBOX: Your request for full access wasn't approved.", action: "See Why" },
};

const TONES = {
    warning: { strip: "border-warning-200 bg-warning-50 text-warning-600", icon: "text-warning-500" },
    info: { strip: "border-info-200 bg-info-50 text-info-600", icon: "text-info-500" },
    danger: { strip: "border-danger-200 bg-danger-50 text-danger-600", icon: "text-danger-500" },
};

/** Strip under the header while the workspace is in sandbox mode, so demo data is never mistaken for real. */
export const SandboxBanner = ({ status }: { status: AccessStatus }) => {
    const { tone, message, action } = STATES[status];
    const style = TONES[tone];
    return (
        <div role="status" className={cx("flex w-full shrink-0 items-center justify-center gap-4 border-b p-2 text-xs", style.strip)}>
            <p className="flex items-center gap-2">
                {/* Blohon "info", filled */}
                <InfoIcon variant="fill" size={16} className={cx("shrink-0", style.icon)} />
                {message}
            </p>
            <Link
                href={ACCESS_HREF}
                className="shrink-0 rounded-xs font-medium tracking-[-0.24px] underline underline-offset-2 outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2"
            >
                {action}
            </Link>
        </div>
    );
};
