"use client";

import { useCallback, useEffect, useState } from "react";
import { Button as AriaButton } from "react-aria-components";
import { ROLE_LABELS } from "@averra/api/rules";
import { PlusIcon } from "@/components/icons";
import { PageHeader } from "@/components/application/app-shell/page-header";
import { textButton } from "@/components/application/auth/auth-ui";
import { appPrimaryButton } from "@/components/application/buttons";
import { apiPost } from "@/lib/api";
import { cx } from "@/utils/cx";
import { InviteDialog } from "./invite-dialog";
import { ResetTwoStepDialog } from "./reset-two-step-dialog";
import type { Team, TeamMember } from "./types";

const daysFrom = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

const Pill = ({ tone, children }: { tone: "neutral" | "warning" | "success"; children: string }) => (
    <span
        className={cx(
            "inline-flex rounded-xs px-1.5 py-0.5 text-xs font-medium",
            tone === "success" && "bg-success-50 text-success-700",
            tone === "warning" && "bg-warning-50 text-warning-600",
            tone === "neutral" && "bg-neutral-100 text-neutral-700",
        )}
    >
        {children}
    </span>
);

/**
 * Setup › Users: the workspace's people and pending invites. Admins can invite, resend and cancel.
 * Also the Averra team's own page (/staff/team), which adds two-step sign-in and its reset.
 */
export const TeamPage = ({ title = "Users" }: { title?: string }) => {
    const [team, setTeam] = useState<Team | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [inviteOpen, setInviteOpen] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);
    const [resetting, setResetting] = useState<TeamMember | null>(null);
    const [busy, setBusy] = useState<string | null>(null);

    const load = useCallback(async () => {
        const response = await fetch("/api/team", { credentials: "same-origin" }).catch(() => null);
        if (!response?.ok) return setLoadError("Couldn't load your team. Refresh to try again.");
        setLoadError(null);
        setTeam(await response.json());
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data on mount
        void load();
    }, [load]);

    const act = async (id: string, action: "resend" | "revoke", email: string) => {
        setBusy(id);
        setNotice(null);
        const result = await apiPost(`/api/invites/${id}/${action}`);
        setBusy(null);
        setNotice(result.ok ? (action === "resend" ? `New invite sent to ${email}.` : `Invite to ${email} cancelled.`) : result.error.message);
        await load();
    };

    /** Set for the Averra team only. */
    const showsTwoStep = team?.members.some((m) => m.twoStep !== null);

    const inviteButton = team?.me.isAdmin && (
        <AriaButton onPress={() => setInviteOpen(true)} isDisabled={!team.canInvite} className={appPrimaryButton}>
            <PlusIcon size={14} weight={1.5} />
            {team.sandbox ? "Invite an admin" : "Invite people"}
        </AriaButton>
    );

    return (
        <>
            <PageHeader title={title} actions={inviteButton} />
            <div className="flex flex-col gap-4 px-8 pt-4 pb-8">
                {team?.sandbox && (
                    <p className="text-sm text-neutral-600">
                        Until Averra approves your workspace, it can have two admins: you and one person you invite.{" "}
                        {team.distributorsEnabled ? "Managers, sales reps and distributors" : "Managers and sales reps"} can be invited once it&rsquo;s live.
                    </p>
                )}
                <p role="status" aria-live="polite" className={cx("text-sm text-neutral-900", !notice && "sr-only")}>
                    {notice}
                </p>
                {loadError && <p className="text-sm text-danger-600">{loadError}</p>}

                {team && (
                    <table className="w-full max-w-4xl text-left text-sm">
                        <thead className="border-b border-neutral-200 text-xs text-neutral-500">
                            <tr>
                                <th className="py-2 pr-4 font-normal">Name</th>
                                <th className="py-2 pr-4 font-normal">Email</th>
                                <th className="py-2 pr-4 font-normal">Role</th>
                                <th className="py-2 pr-4 font-normal">Status</th>
                                {showsTwoStep && <th className="py-2 pr-4 font-normal">Two-step sign-in</th>}
                                <th className="py-2 font-normal">
                                    <span className="sr-only">Actions</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200">
                            {team.members.map((m) => (
                                <tr key={m.id}>
                                    <td className="py-3 pr-4">
                                        <div className="text-neutral-900">
                                            {m.name}
                                            {m.id === team.me.id && <span className="text-neutral-500"> (you)</span>}
                                        </div>
                                        <div className="text-xs text-neutral-500">{m.username}</div>
                                    </td>
                                    <td className="py-3 pr-4 text-neutral-700">{m.email}</td>
                                    <td className="py-3 pr-4 text-neutral-700">{ROLE_LABELS[m.role]}</td>
                                    <td className="py-3 pr-4">
                                        <Pill tone="success">Active</Pill>
                                    </td>
                                    {showsTwoStep && (
                                        <td className="py-3 pr-4">{m.twoStep ? <Pill tone="success">On</Pill> : <Pill tone="neutral">Not set up</Pill>}</td>
                                    )}
                                    <td className="py-3 text-right whitespace-nowrap">
                                        {team.me.isAdmin && m.twoStep && m.id !== team.me.id && (
                                            <button
                                                type="button"
                                                aria-label={`Reset ${m.name}'s two-step sign-in`}
                                                onClick={() => {
                                                    setNotice(null);
                                                    setResetting(m);
                                                }}
                                                className={textButton}
                                            >
                                                Reset two-step
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {team.invites.map((i) => (
                                <tr key={i.id}>
                                    <td className="py-3 pr-4 text-neutral-900">{i.name}</td>
                                    <td className="py-3 pr-4 text-neutral-700">{i.email}</td>
                                    <td className="py-3 pr-4 text-neutral-700">{ROLE_LABELS[i.role]}</td>
                                    <td className="py-3 pr-4">
                                        {i.expired ? (
                                            <Pill tone="neutral">Invite expired</Pill>
                                        ) : (
                                            <span className="flex flex-wrap items-center gap-2">
                                                <Pill tone="warning">Invited</Pill>
                                                <span className="text-xs text-neutral-500">expires {relative.format(daysFrom(i.expiresAt), "day")}</span>
                                            </span>
                                        )}
                                    </td>
                                    {showsTwoStep && <td />}
                                    <td className="py-3 text-right whitespace-nowrap">
                                        {team.me.isAdmin && (
                                            <span className="inline-flex gap-4">
                                                <button
                                                    type="button"
                                                    disabled={busy === i.id}
                                                    onClick={() => act(i.id, "resend", i.email)}
                                                    className={textButton}
                                                >
                                                    Resend
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busy === i.id}
                                                    onClick={() => act(i.id, "revoke", i.email)}
                                                    className={textButton}
                                                >
                                                    Cancel invite
                                                </button>
                                            </span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            <ResetTwoStepDialog
                member={resetting}
                onClose={() => setResetting(null)}
                onReset={(member) => {
                    setNotice(`${member.name}'s two-step sign-in was reset. They'll set it up again when they next log in.`);
                    void load();
                }}
            />
            {team && (
                <InviteDialog
                    isOpen={inviteOpen}
                    onOpenChange={setInviteOpen}
                    roles={team.roles}
                    sandbox={team.sandbox}
                    onInvited={(email) => {
                        setNotice(`Invite sent to ${email}.`);
                        void load();
                    }}
                />
            )}
        </>
    );
};
