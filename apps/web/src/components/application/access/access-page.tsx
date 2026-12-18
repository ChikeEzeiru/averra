"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { normalizeRcNumber, normalizeWebsite } from "@averra/api/rules";
import type { AppIcon } from "@/components/icons";
import { AlertCircleIcon, BriefcaseIcon, BuildingIcon, CheckIcon, ChevronDownIcon, ClockIcon, FileIcon, GlobeIcon, XCircleIcon } from "@/components/icons";
import { PageHeader } from "@/components/application/app-shell/page-header";
import { AuthField, FormError } from "@/components/application/auth/auth-ui";
import { appPrimaryButton } from "@/components/application/buttons";
import { useValidatedFields } from "@/components/application/auth/use-validated-fields";
import { apiPost } from "@/lib/api";
import { cx } from "@/utils/cx";
import type { RequestStatus } from "./status-badge";

type AccessRequest = {
    reference: string;
    status: RequestStatus;
    registeredName: string;
    country: string;
    rcNumber: string;
    website: string | null;
    industry: string;
    jobTitle: string;
    submittedAt: string;
    reviewedAt: string | null;
    decisionMessage: string | null;
};

type Access = {
    isAdmin: boolean;
    canSubmit: boolean;
    industries: string[];
    defaults: { registeredName: string };
    request: AccessRequest | null;
};

const dateTime = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });

/** Settings › Full access: ask the Averra team to approve the workspace, and follow the request. */
export const AccessPage = ({ workspaceName, live }: { workspaceName: string; live: boolean }) => {
    const router = useRouter();
    const [access, setAccess] = useState<Access | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);

    const load = useCallback(async () => {
        const response = await fetch("/api/access", { credentials: "same-origin" }).catch(() => null);
        if (!response?.ok) return setLoadError("Couldn't load your request. Refresh to try again.");
        setLoadError(null);
        setAccess(await response.json());
        // The sandbox banner lives in the app layout, which stays as it was when moving between pages.
        // Refresh it so it matches what this page shows (the request may have changed since it rendered).
        router.refresh();
    }, [router]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data on mount
        void load();
    }, [load]);

    const request = access?.request ?? null;

    return (
        <>
            <PageHeader title="Full access" />
            <div className="flex max-w-2xl flex-col gap-6 px-8 pt-4 pb-10">
                {loadError && <p className="text-sm text-danger-600">{loadError}</p>}
                {access && <Status access={access} workspaceName={workspaceName} live={live} />}
                {access?.canSubmit && (
                    <RequestForm
                        // A fresh form (with the right starting values) once the request changes
                        key={request?.reference ?? "new"}
                        industries={access.industries}
                        initial={request ?? { registeredName: access.defaults.registeredName }}
                        resubmitting={!!request}
                        onSent={load}
                    />
                )}
                {request && request.status !== "needs_info" && <Summary request={request} />}
            </div>
        </>
    );
};

// ---------------------------------------------------------------------------
// Where the request stands
// ---------------------------------------------------------------------------

const Callout = ({
    tone,
    icon: Icon,
    title,
    children,
}: {
    tone: "warning" | "info" | "success" | "danger";
    icon: AppIcon;
    title: string;
    children: ReactNode;
}) => (
    <div
        className={cx(
            "flex gap-3 rounded-xs border p-4 text-sm",
            tone === "warning" && "border-warning-200 bg-warning-50",
            tone === "info" && "border-info-200 bg-info-50",
            tone === "success" && "border-success-200 bg-success-50",
            tone === "danger" && "border-danger-200 bg-danger-50",
        )}
    >
        <Icon
            size={18}
            className={cx(
                "mt-px shrink-0",
                tone === "warning" && "text-warning-500",
                tone === "info" && "text-info-500",
                tone === "success" && "text-success-600",
                tone === "danger" && "text-danger-500",
            )}
        />
        <div className="flex min-w-0 flex-col gap-1.5">
            <p className="font-medium text-neutral-900">{title}</p>
            <div className="flex flex-col gap-2 text-neutral-700">{children}</div>
        </div>
    </div>
);

const Status = ({ access, workspaceName, live }: { access: Access; workspaceName: string; live: boolean }) => {
    const request = access.request;
    if (live || request?.status === "approved")
        return (
            <Callout tone="success" icon={CheckIcon} title={`${workspaceName} has full access`}>
                <p>
                    The Averra team approved your workspace{request?.reviewedAt ? ` on ${dateTime.format(new Date(request.reviewedAt))}` : ""}. You can invite
                    your whole team.
                </p>
            </Callout>
        );
    if (!request)
        return (
            <div className="flex flex-col gap-2 text-sm text-neutral-700">
                <p>
                    {workspaceName} is a sandbox: you&rsquo;re looking at demo data, and only two admins can use it. Once the Averra team confirms your company
                    is real, you can invite managers, sales reps and distributors, and start working with your own data.
                </p>
                <p>{access.isAdmin ? "We reply within 24–48 business hours." : "Ask your workspace admin to send the request."}</p>
            </div>
        );
    if (request.status === "submitted")
        return (
            <Callout tone="warning" icon={ClockIcon} title="We're reviewing your request">
                <p>
                    Sent {dateTime.format(new Date(request.submittedAt))} · reference {request.reference}. Expect a reply by email within 24–48 business hours.
                    Until then you can keep exploring with demo data.
                </p>
            </Callout>
        );
    if (request.status === "needs_info")
        return (
            <Callout tone="info" icon={AlertCircleIcon} title="The Averra team needs a few more details">
                <p className="whitespace-pre-line wrap-anywhere text-neutral-900">{request.decisionMessage}</p>
                <p>{access.isAdmin ? "Update your request below and send it again." : "Your workspace admin can update the request."}</p>
            </Callout>
        );
    return (
        <Callout tone="danger" icon={XCircleIcon} title="Your request wasn't approved">
            <p className="whitespace-pre-line wrap-anywhere text-neutral-900">{request.decisionMessage}</p>
            <p>
                If you can resolve this, contact Averra support with your reference number ({request.reference}) and the details that fix it. You can&rsquo;t
                send a new request yourself.
            </p>
        </Callout>
    );
};

/** What was sent, read-only. */
const Summary = ({ request }: { request: AccessRequest }) => (
    <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium tracking-[-0.28px] text-neutral-950">What you sent</h2>
        <dl className="grid grid-cols-[minmax(0,12rem)_1fr] text-sm">
            {(
                [
                    ["Registered name", request.registeredName],
                    ["Country", request.country],
                    ["CAC number", request.rcNumber],
                    ["Website", request.website ?? "—"],
                    ["Industry", request.industry],
                    ["Your position", request.jobTitle],
                    ["Reference", request.reference],
                ] as const
            ).map(([label, value]) => (
                <div key={label} className="contents">
                    <dt className="border-b border-neutral-100 py-3 pr-4 text-neutral-500">{label}</dt>
                    <dd className="border-b border-neutral-100 py-3 text-neutral-800">{value}</dd>
                </div>
            ))}
        </dl>
    </section>
);

// ---------------------------------------------------------------------------
// The form
// ---------------------------------------------------------------------------

const NOTE_REQUIRED = "Tell the Averra team what you've changed or send what they asked for";

const rules = {
    registeredName: (v: string) => (v.trim() ? null : "Enter your company's name as registered with the CAC"),
    rcNumber: (v: string) => (!v.trim() ? "Enter your CAC number" : normalizeRcNumber(v) ? null : "Enter your CAC number, like RC123456 or BN1234567"),
    website: (v: string) => (normalizeWebsite(v) === null ? "Enter a web address, like yourcompany.com" : null),
    jobTitle: (v: string) => (v.trim() ? null : "Enter your position in the company"),
};

const RequestForm = ({
    industries,
    initial,
    resubmitting,
    onSent,
}: {
    industries: string[];
    initial: Partial<AccessRequest>;
    resubmitting: boolean;
    onSent: () => Promise<void>;
}) => {
    const { values, field, validateAll, showError } = useValidatedFields(rules, {
        registeredName: initial.registeredName ?? "",
        rcNumber: initial.rcNumber ?? "",
        website: initial.website ?? "",
        jobTitle: initial.jobTitle ?? "",
    });
    const [industry, setIndustry] = useState(initial.industry ?? "");
    const [industryError, setIndustryError] = useState<string | null>(null);
    const [pending, setPending] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const industryId = useId();
    const noteId = useId();
    const [note, setNote] = useState("");
    const [noteError, setNoteError] = useState<string | null>(null);

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFormError(null);
        if (pending) return;
        const fieldsOk = validateAll();
        const industryOk = !!industry;
        setIndustryError(industryOk ? null : "Choose your industry");
        const noteOk = !resubmitting || !!note.trim();
        setNoteError(noteOk ? null : NOTE_REQUIRED);
        if (!fieldsOk || !industryOk || !noteOk) {
            if (fieldsOk) document.getElementById(industryOk ? noteId : industryId)?.focus();
            return;
        }
        setPending(true);
        const result = await apiPost("/api/access", { ...values, industry, note });
        setPending(false);
        if (!result.ok) {
            const { field: key, message } = result.error;
            if (key === "industry") setIndustryError(message);
            else if (key === "note") setNoteError(message);
            else if (key && key in rules) showError(key as keyof typeof rules, message);
            else setFormError(message);
            return;
        }
        // Reloading the request also refreshes the banner
        await onSent();
    };

    return (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6 rounded-xs border border-neutral-100 p-6">
            <div className="flex flex-col gap-1">
                <h2 className="text-sm font-medium tracking-[-0.28px] text-neutral-950">{resubmitting ? "Update your request" : "Request full access"}</h2>
                <p className="text-sm text-neutral-500">We check these against the Corporate Affairs Commission (CAC) register.</p>
            </div>
            {resubmitting && (
                <div className="flex flex-col gap-1">
                    <label htmlFor={noteId} className="text-xs text-neutral-800">
                        Reply to the Averra team
                    </label>
                    <textarea
                        id={noteId}
                        value={note}
                        maxLength={2000}
                        aria-invalid={!!noteError}
                        aria-describedby={noteError ? `${noteId}-error` : undefined}
                        onChange={(event) => {
                            setNote(event.target.value);
                            if (event.target.value.trim()) setNoteError(null);
                        }}
                        placeholder="Send what they asked for (a link, a correction) or say what you've changed below"
                        className={cx(
                            "h-28 w-full resize-y rounded-xs bg-white p-3 text-sm text-neutral-900 shadow-[0_1px_1px_rgb(0_0_0/0.05)] ring-1 outline-none ring-inset placeholder:text-neutral-500 focus:ring-2",
                            noteError ? "ring-danger-500 focus:ring-danger-500" : "ring-neutral-200 focus:ring-graphite-500",
                        )}
                    />
                    {noteError && (
                        <p id={`${noteId}-error`} className="text-xs text-danger-600">
                            {noteError}
                        </p>
                    )}
                </div>
            )}
            <div className="flex flex-col gap-4">
                <AuthField
                    label="Registered company name"
                    name="registeredName"
                    placeholder="As on your CAC certificate"
                    icon={BuildingIcon}
                    isRequired
                    maxLength={200}
                    {...field("registeredName")}
                />
                <AuthField
                    label="CAC number"
                    name="rcNumber"
                    placeholder="e.g. RC123456"
                    icon={FileIcon}
                    isRequired
                    maxLength={20}
                    hint="RC for companies, BN for business names"
                    {...field("rcNumber")}
                />
                <AuthField
                    label="Website (optional)"
                    name="website"
                    placeholder="e.g. yourcompany.com"
                    icon={GlobeIcon}
                    maxLength={200}
                    {...field("website")}
                />
                <div className="flex w-full flex-col gap-1">
                    <label htmlFor={industryId} className="text-xs text-neutral-800">
                        Industry
                    </label>
                    <div className="relative">
                        <select
                            id={industryId}
                            name="industry"
                            value={industry}
                            required
                            aria-invalid={!!industryError}
                            aria-describedby={industryError ? `${industryId}-error` : undefined}
                            onChange={(event) => {
                                setIndustry(event.target.value);
                                if (event.target.value) setIndustryError(null);
                            }}
                            className={cx(
                                "h-9 w-full cursor-pointer appearance-none rounded-xs bg-white pr-9 pl-3 text-sm shadow-[0_1px_1px_rgb(0_0_0/0.05)] ring-1 outline-none ring-inset",
                                industry ? "text-neutral-900" : "text-neutral-500",
                                industryError ? "ring-danger-500 focus:ring-2" : "ring-neutral-200 focus:ring-2 focus:ring-graphite-500",
                            )}
                        >
                            <option value="" disabled>
                                Choose your industry
                            </option>
                            {industries.map((name) => (
                                <option key={name} value={name}>
                                    {name}
                                </option>
                            ))}
                        </select>
                        <ChevronDownIcon size={16} weight={1.5} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-neutral-500" />
                    </div>
                    {industryError && (
                        <p id={`${industryId}-error`} className="text-xs text-danger-600">
                            {industryError}
                        </p>
                    )}
                </div>
                <AuthField
                    label="Your position"
                    name="jobTitle"
                    placeholder="e.g. Head of Commercial"
                    icon={BriefcaseIcon}
                    isRequired
                    maxLength={120}
                    {...field("jobTitle")}
                />
            </div>
            <FormError message={formError} />
            <div className="flex">
                <button type="submit" disabled={pending} className={cx(appPrimaryButton, "self-start")}>
                    {pending ? "Sending…" : resubmitting ? "Send updated request" : "Send request"}
                </button>
            </div>
        </form>
    );
};
