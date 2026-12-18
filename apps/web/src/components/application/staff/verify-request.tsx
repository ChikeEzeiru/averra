"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Button as AriaButton, Checkbox, Dialog, Heading, Modal, ModalOverlay } from "react-aria-components";
import { CheckIcon, CloseIcon } from "@/components/icons";
import { FormError, primaryButton, secondaryButton } from "@/components/application/auth/auth-ui";
import { StatusBadge } from "@/components/application/access/status-badge";
import type { RequestStatus } from "@/components/application/access/status-badge";
import { apiPost } from "@/lib/api";
import { cx } from "@/utils/cx";
import { StaffBreadcrumbs } from "./staff-shell";

type Detail = {
    id: string;
    reference: string;
    status: RequestStatus;
    registeredName: string;
    country: string;
    rcNumber: string;
    website: string | null;
    industry: string;
    submittedAt: string;
    checklist: string[];
    reviewerNotes: string;
    decisionMessage: string | null;
    customerNote: string | null;
    reviewedAt: string | null;
    workspace: { name: string; slug: string; mode: string; createdAt: string };
    admin: { name: string; email: string; jobTitle: string } | null;
    history: {
        kind: "submitted" | "resubmitted" | "info_requested" | "approved" | "rejected";
        message: string | null;
        createdAt: string;
        actor: string | null;
    }[];
    checklistItems: { key: string; label: string }[];
};

type Decision = "approve" | "request_info" | "reject";

const dateTime = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });

const HISTORY_LABELS: Record<Detail["history"][number]["kind"], string> = {
    submitted: "sent the request",
    resubmitted: "sent more details",
    info_requested: "asked for more information",
    approved: "approved the request",
    rejected: "rejected the request",
};

/** Figma "Account Verification Portal - details" (240:10523): check a company, then approve, ask for more, or reject. */
export const VerifyRequest = ({ id }: { id: string }) => {
    const [detail, setDetail] = useState<Detail | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [decision, setDecision] = useState<Decision | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const load = useCallback(async () => {
        const response = await fetch(`/api/staff/requests/${id}`, { credentials: "same-origin" }).catch(() => null);
        if (!response?.ok) return setLoadError(response?.status === 404 ? "This request doesn't exist." : "Couldn't load this request. Refresh to try again.");
        setLoadError(null);
        setDetail(await response.json());
    }, [id]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data on mount
        void load();
    }, [load]);

    if (loadError) return <p className="px-8 pt-6 text-sm text-danger-600">{loadError}</p>;
    if (!detail) return <p className="px-8 pt-6 text-sm text-neutral-500">Loading…</p>;

    const open = detail.status === "submitted";
    const checklistDone = detail.checklistItems.every((item) => detail.checklist.includes(item.key));

    return (
        <div className="flex flex-col gap-8 py-6">
            {/* Page header */}
            <div className="flex flex-col gap-4 px-8">
                <StaffBreadcrumbs trail={[{ label: "Account verification", href: "/staff" }]} current={`Verify - ${detail.registeredName}`} />
                <h1 className="text-xl/7 font-semibold tracking-[-0.4px] text-neutral-900">Verify account</h1>
            </div>

            <div className="flex flex-col gap-0.5 px-8">
                <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-sm font-medium tracking-[-0.28px] text-neutral-950">{detail.registeredName}</h2>
                    <StatusBadge status={detail.status} label={open ? "Awaiting review" : undefined} icon={false} />
                </div>
                <p className="text-sm text-neutral-500">{detail.reference}</p>
            </div>

            {open && detail.customerNote && (
                <div className="mx-8 flex max-w-3xl flex-col gap-1 rounded-xs border border-info-200 bg-info-50 p-4 text-sm">
                    <p className="font-medium text-neutral-900">Their reply to your request for information</p>
                    <p className="whitespace-pre-line wrap-anywhere text-neutral-700">{detail.customerNote}</p>
                </div>
            )}

            <p
                key={notice}
                role="status"
                aria-live="polite"
                className={cx("px-8 text-sm text-neutral-900 animate-in fade-in duration-200", !notice && "sr-only")}
            >
                {notice}
            </p>

            <div className="flex flex-wrap gap-x-16 gap-y-10 px-8">
                {/* Left: what the company sent */}
                <div className="flex min-w-[min(100%,480px)] flex-1 flex-col gap-8">
                    <FieldTable
                        title="Company information"
                        rows={[
                            ["Registered name", detail.registeredName],
                            ["Country", detail.country],
                            ["Registration number", detail.rcNumber],
                            [
                                "Website",
                                detail.website ? (
                                    <a
                                        href={`https://${detail.website}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="rounded-xs underline underline-offset-2 outline-focus-ring hover:text-neutral-900 focus-visible:outline-2"
                                    >
                                        {detail.website}
                                    </a>
                                ) : (
                                    "—"
                                ),
                            ],
                            ["Industry", detail.industry],
                            ["Workspace", `${detail.workspace.name} (${detail.workspace.slug})`],
                        ]}
                    />
                    <FieldTable
                        title="Administrator details"
                        rows={[
                            ["Administrator name", detail.admin?.name ?? "—"],
                            ["Email", detail.admin?.email ?? "—"],
                            ["Role", detail.admin?.jobTitle ?? "—"],
                        ]}
                    />
                </div>

                {/* Right: the reviewer's work */}
                <div className="flex w-full max-w-[520px] flex-1 flex-col gap-8">
                    <ReviewChecklist detail={detail} editable={open} onChange={(checklist) => setDetail({ ...detail, checklist })} />
                    <ReviewerNotes id={detail.id} initial={detail.reviewerNotes} />
                    <History history={detail.history} />
                </div>
            </div>

            {/* Actions (Figma 240:12085) */}
            <div className="flex flex-col gap-2 px-8 py-2">
                {open ? (
                    <>
                        <div className="flex flex-wrap items-center gap-4">
                            <AriaButton onPress={() => setDecision("approve")} isDisabled={!checklistDone} className={cx(primaryButton, "px-4")}>
                                Approve
                            </AriaButton>
                            <AriaButton onPress={() => setDecision("request_info")} className={cx(secondaryButton, "px-4 text-neutral-700")}>
                                Request information
                            </AriaButton>
                            <AriaButton
                                onPress={() => setDecision("reject")}
                                className="cursor-pointer rounded-xs px-4 py-2 text-sm font-semibold text-danger-600 outline-focus-ring transition-[background-color,transform] duration-150 ease-out hover:bg-danger-50 focus-visible:outline-2 pressed:scale-[0.97] active:scale-[0.97] motion-reduce:transform-none"
                            >
                                Reject
                            </AriaButton>
                        </div>
                        {!checklistDone && <p className="text-xs text-neutral-500">Tick every item on the checklist to approve.</p>}
                    </>
                ) : (
                    <p className="text-sm text-neutral-600">
                        {detail.status === "needs_info"
                            ? "Waiting for the company to send more details. It comes back to the queue when they do."
                            : `${detail.status === "approved" ? "Approved" : "Rejected"}${detail.reviewedAt ? ` on ${dateTime.format(new Date(detail.reviewedAt))}` : ""}.`}
                    </p>
                )}
            </div>

            <DecisionDialog
                decision={decision}
                company={detail.registeredName}
                requestId={detail.id}
                onClose={() => setDecision(null)}
                onDone={async (message) => {
                    setNotice(message);
                    await load();
                }}
            />
        </div>
    );
};

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------

const SectionTitle = ({ title, description }: { title: string; description?: string }) => (
    <div className="flex flex-col gap-0.5">
        <h3 className="text-sm font-medium tracking-[-0.28px] text-neutral-950">{title}</h3>
        {description && <p className="text-sm text-neutral-500">{description}</p>}
    </div>
);

/** Figma "Content" tables: Field | Submitted information, 40px header, 60px rows. */
const FieldTable = ({ title, rows }: { title: string; rows: [string, ReactNode][] }) => (
    <section className="flex flex-col gap-3">
        <SectionTitle title={title} />
        <table className="w-full table-fixed text-left text-sm">
            <thead>
                <tr className="h-10 border-b border-neutral-100 text-xs/[18px] font-semibold text-neutral-500">
                    <th className="px-6 font-semibold">Field</th>
                    <th className="px-6 font-semibold">Submitted information</th>
                </tr>
            </thead>
            <tbody>
                {rows.map(([label, value]) => (
                    <tr key={label} className="h-[60px] border-b border-neutral-100 text-neutral-600">
                        <th scope="row" className="px-6 font-normal">
                            {label}
                        </th>
                        <td className="px-6 wrap-anywhere">{value}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    </section>
);

/** Ticks are saved as they're made, so another reviewer (or a reload) sees the same progress. */
const ReviewChecklist = ({ detail, editable, onChange }: { detail: Detail; editable: boolean; onChange: (checklist: string[]) => void }) => {
    const [error, setError] = useState<string | null>(null);
    const toggle = async (key: string, checked: boolean) => {
        const previous = detail.checklist;
        const next = checked ? [...previous, key] : previous.filter((k) => k !== key);
        onChange(next);
        const response = await fetch(`/api/staff/requests/${detail.id}`, {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ checklist: next }),
            credentials: "same-origin",
        }).catch(() => null);
        if (response?.ok) return setError(null);
        onChange(previous);
        setError("Couldn't save that tick. Try again.");
    };
    return (
        <section className="flex flex-col gap-4">
            <SectionTitle title="Verification checklist" description="Tick each check as you complete it. All are needed to approve." />
            <div className="flex flex-col gap-2">
                {detail.checklistItems.map((item) => (
                    <Checkbox
                        key={item.key}
                        isSelected={detail.checklist.includes(item.key)}
                        isDisabled={!editable}
                        onChange={(checked) => void toggle(item.key, checked)}
                        className="group flex cursor-pointer items-start gap-2 text-sm text-neutral-700 disabled:cursor-default"
                    >
                        <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-xs bg-white ring-1 ring-neutral-300 ring-inset group-selected:bg-neutral-900 group-selected:ring-neutral-900 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-focus-ring group-disabled:opacity-60">
                            <CheckIcon size={12} weight={2} className="hidden text-white group-selected:block" />
                        </span>
                        {item.label}
                    </Checkbox>
                ))}
            </div>
            {error && <p className="text-xs text-danger-600">{error}</p>}
        </section>
    );
};

/** Private to the Averra team. Saved when the reviewer pauses or leaves the box. */
const ReviewerNotes = ({ id, initial }: { id: string; initial: string }) => {
    const [notes, setNotes] = useState(initial);
    const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
    const saved = useRef(initial);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const fieldId = useId();

    const save = useCallback(
        async (value: string) => {
            if (value === saved.current) return;
            setState("saving");
            const response = await fetch(`/api/staff/requests/${id}`, {
                method: "PATCH",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ reviewerNotes: value }),
                credentials: "same-origin",
            }).catch(() => null);
            if (response?.ok) saved.current = value;
            setState(response?.ok ? "saved" : "error");
        },
        [id],
    );

    useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

    return (
        <section className="flex flex-col gap-4">
            <div className="flex items-end justify-between gap-4">
                <div className="flex flex-col gap-0.5">
                    <label htmlFor={fieldId} className="text-sm font-medium tracking-[-0.28px] text-neutral-950">
                        Internal reviewer notes
                    </label>
                    <p className="text-sm text-neutral-500">Notes are visible only to authorised Averra personnel.</p>
                </div>
                <span
                    key={state}
                    aria-live="polite"
                    className={cx("shrink-0 text-xs animate-in fade-in duration-150", state === "error" ? "text-danger-600" : "text-neutral-500")}
                >
                    {state === "saving" ? "Saving…" : state === "saved" ? "Saved" : state === "error" ? "Not saved" : ""}
                </span>
            </div>
            <textarea
                id={fieldId}
                value={notes}
                maxLength={5000}
                onChange={(event) => {
                    const value = event.target.value;
                    setNotes(value);
                    if (timer.current) clearTimeout(timer.current);
                    timer.current = setTimeout(() => void save(value), 800);
                }}
                onBlur={() => {
                    if (timer.current) clearTimeout(timer.current);
                    void save(notes);
                }}
                placeholder="What you checked, what you found"
                className="h-40 w-full resize-y rounded-xs bg-white p-3 text-sm text-neutral-900 shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 ring-neutral-200 outline-none ring-inset placeholder:text-neutral-500 focus:ring-2 focus:ring-graphite-500"
            />
        </section>
    );
};

const History = ({ history }: { history: Detail["history"] }) => (
    <section className="flex flex-col gap-4">
        <SectionTitle title="History" />
        <ol className="flex flex-col gap-3">
            {history.map((event, i) => (
                <li key={`${event.createdAt}-${i}`} className="flex flex-col gap-0.5 text-sm">
                    <p className="text-neutral-800">
                        {event.actor ?? "Someone"} {HISTORY_LABELS[event.kind]}
                    </p>
                    {event.message && <p className="whitespace-pre-line wrap-anywhere text-neutral-600">&ldquo;{event.message}&rdquo;</p>}
                    <p className="text-xs text-neutral-500">{dateTime.format(new Date(event.createdAt))}</p>
                </li>
            ))}
        </ol>
    </section>
);

// ---------------------------------------------------------------------------
// Approve / request information / reject
// ---------------------------------------------------------------------------

const DECISIONS: Record<
    Decision,
    { title: string; body: (company: string) => string; button: string; label?: string; placeholder?: string; done: (company: string) => string }
> = {
    approve: {
        title: "Approve this company?",
        body: (company) => `${company} leaves the sandbox and gets full access. Its admins are emailed straight away.`,
        button: "Approve",
        done: (company) => `${company} is approved.`,
    },
    request_info: {
        title: "Request information",
        body: (company) => `${company}'s admins get this message by email and can update their request.`,
        button: "Send request",
        label: "What do you need from them?",
        placeholder: "e.g. The registered name doesn't match the CAC register. Send the name exactly as it appears on your certificate.",
        done: (company) => `Asked ${company} for more information.`,
    },
    reject: {
        title: "Reject this request?",
        body: (company) => `${company} can't send another request themselves; they'll be told to contact support with a fix. This is emailed to their admins.`,
        button: "Reject request",
        label: "Why? (sent to the company)",
        placeholder: "e.g. We couldn't find this RC number on the CAC register.",
        done: (company) => `${company}'s request was rejected.`,
    },
};

const DecisionDialog = ({
    decision,
    company,
    requestId,
    onClose,
    onDone,
}: {
    decision: Decision | null;
    company: string;
    requestId: string;
    onClose: () => void;
    onDone: (message: string) => Promise<void>;
}) => (
    <ModalOverlay
        isOpen={!!decision}
        onOpenChange={(open) => !open && onClose()}
        isDismissable
        className={cx(
            "fixed inset-0 z-50 flex items-start justify-center bg-neutral-900/20 px-4 pt-[12vh]",
            "entering:animate-in entering:fade-in entering:duration-150 entering:ease-out exiting:animate-out exiting:fade-out exiting:duration-100 motion-reduce:animate-none",
        )}
    >
        <Modal
            className={cx(
                "w-full max-w-[480px] rounded-[6px] bg-white shadow-xl ring-1 ring-neutral-200",
                "entering:animate-in entering:zoom-in-[0.98] entering:duration-150 entering:ease-out exiting:animate-out exiting:zoom-out-[0.98] exiting:duration-100 motion-reduce:animate-none",
            )}
        >
            <Dialog className="outline-none">
                {({ close }) => decision && <DecisionForm decision={decision} company={company} requestId={requestId} close={close} onDone={onDone} />}
            </Dialog>
        </Modal>
    </ModalOverlay>
);

const DecisionForm = ({
    decision,
    company,
    requestId,
    close,
    onDone,
}: {
    decision: Decision;
    company: string;
    requestId: string;
    close: () => void;
    onDone: (message: string) => Promise<void>;
}) => {
    const copy = DECISIONS[decision];
    const [message, setMessage] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [pending, setPending] = useState(false);
    const fieldId = useId();
    const needsMessage = decision !== "approve";

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (pending) return;
        setFormError(null);
        if (needsMessage && !message.trim()) {
            setError(decision === "reject" ? "Tell the company why, so they know what to fix" : "Tell the company what you need from them");
            document.getElementById(fieldId)?.focus();
            return;
        }
        setPending(true);
        const result = await apiPost(`/api/staff/requests/${requestId}/decision`, { action: decision, message });
        setPending(false);
        if (!result.ok) {
            if (result.error.field === "message") setError(result.error.message);
            else setFormError(result.error.message);
            return;
        }
        close();
        await onDone(copy.done(company));
    };

    return (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6 p-6">
            <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1">
                    <Heading slot="title" className="text-base/6 font-semibold text-neutral-950">
                        {copy.title}
                    </Heading>
                    <p className="text-sm text-neutral-600">{copy.body(company)}</p>
                </div>
                <AriaButton
                    slot="close"
                    aria-label="Close"
                    className="-mt-1 -mr-2 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-xs text-neutral-500 outline-focus-ring hover:bg-neutral-100 hover:text-neutral-800 focus-visible:outline-2"
                >
                    <CloseIcon size={16} weight={1.5} />
                </AriaButton>
            </div>
            {needsMessage && (
                <div className="flex flex-col gap-1">
                    <label htmlFor={fieldId} className="text-xs text-neutral-800">
                        {copy.label}
                    </label>
                    <textarea
                        id={fieldId}
                        autoFocus
                        value={message}
                        maxLength={2000}
                        aria-invalid={!!error}
                        aria-describedby={error ? `${fieldId}-error` : undefined}
                        onChange={(event) => {
                            setMessage(event.target.value);
                            if (event.target.value.trim()) setError(null);
                        }}
                        placeholder={copy.placeholder}
                        className={cx(
                            "h-32 w-full resize-y rounded-xs bg-white p-3 text-sm text-neutral-900 shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 outline-none ring-inset placeholder:text-neutral-500 focus:ring-2",
                            error ? "ring-danger-500 focus:ring-danger-500" : "ring-neutral-200 focus:ring-graphite-500",
                        )}
                    />
                    {error && (
                        <p id={`${fieldId}-error`} className="text-xs text-danger-600">
                            {error}
                        </p>
                    )}
                </div>
            )}
            <FormError message={formError} />
            <div className="flex justify-end gap-3">
                <AriaButton slot="close" className={secondaryButton}>
                    Cancel
                </AriaButton>
                <button
                    type="submit"
                    disabled={pending}
                    className={
                        decision === "reject"
                            ? "flex cursor-pointer items-center justify-center rounded-xs bg-danger-600 px-3 py-2 text-sm font-semibold text-white outline-focus-ring transition-[background-color,transform] duration-150 ease-out hover:bg-danger-700 pressed:scale-[0.97] active:scale-[0.97] motion-reduce:transform-none focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            : primaryButton
                    }
                >
                    {pending ? "Saving…" : copy.button}
                </button>
            </div>
        </form>
    );
};
