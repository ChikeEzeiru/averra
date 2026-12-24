"use client";

import { useRouter } from "next/navigation";
import { useId, useOptimistic, useState, useTransition } from "react";
import { Switch } from "react-aria-components";
import { PageHeader } from "@/components/application/app-shell/page-header";
import { apiPost } from "@/lib/api";
import { cx } from "@/utils/cx";

/** Setup › Workflow settings: how the company works, which decides what the app shows. Admins change it; others can look. */
export const WorkflowSettings = ({ distributorsEnabled, canEdit }: { distributorsEnabled: boolean; canEdit: boolean }) => {
    const router = useRouter();
    const [saving, startSaving] = useTransition();
    // Moves at once, and goes back by itself if saving fails
    const [enabled, setEnabled] = useOptimistic(distributorsEnabled);
    const [error, setError] = useState<string | null>(null);
    const labelId = useId();
    const helpId = useId();

    const change = (next: boolean) => {
        setError(null);
        startSaving(async () => {
            setEnabled(next);
            const result = await apiPost("/api/workspace/settings", { distributorsEnabled: next });
            // Refreshes the drawer, search and everything else that depends on it
            if (result.ok) startSaving(() => router.refresh());
            else setError(result.error.message);
        });
    };

    return (
        <>
            <PageHeader title="Workflow settings" />
            <div className="flex max-w-[720px] flex-col gap-2 px-8 pt-6 pb-8">
                <div className="flex items-start justify-between gap-8 rounded-xs border border-neutral-200 px-5 py-4">
                    <div className="flex flex-col gap-1">
                        <h2 id={labelId} className="text-sm font-medium text-neutral-900">
                            Sell through distributors
                        </h2>
                        <p id={helpId} className="text-sm text-neutral-600">
                            Keep this on if any of your products reach outlets through distributors, even if you also sell to some outlets directly. Turning it
                            off hides the distributor pages and the Distributor role. Nothing is deleted.
                        </p>
                    </div>
                    <Switch
                        isSelected={enabled}
                        onChange={change}
                        isDisabled={!canEdit}
                        isReadOnly={saving}
                        aria-labelledby={labelId}
                        aria-describedby={helpId}
                        className="group flex shrink-0 cursor-pointer rounded-full outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <span
                            className={cx(
                                "flex h-5 w-9 items-center rounded-full bg-neutral-300 p-0.5 transition-colors duration-150 ease-out",
                                "group-selected:bg-neutral-900",
                            )}
                        >
                            <span className="size-4 rounded-full bg-white shadow-xs transition-transform duration-150 ease-out group-selected:translate-x-4 motion-reduce:transition-none" />
                        </span>
                    </Switch>
                </div>
                <p role="alert" className={cx("text-sm text-danger-600", !error && "sr-only")}>
                    {error}
                </p>
                {!canEdit && <p className="text-sm text-neutral-600">Only workspace admins can change this.</p>}
            </div>
        </>
    );
};
