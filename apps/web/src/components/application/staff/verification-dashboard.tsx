"use client";

import { useEffect, useId, useState } from "react";
import { Link } from "react-aria-components";
import { ChevronDownIcon, SearchIcon } from "@/components/icons";
import { PageHeader } from "@/components/application/app-shell/page-header";
import { StatusBadge } from "@/components/application/access/status-badge";
import type { RequestStatus } from "@/components/application/access/status-badge";
import { cx } from "@/utils/cx";

type Dashboard = {
    stats: { received: number; pending: number; approved: number; rejected: number };
    daily: { day: string; count: number }[];
    requests: {
        id: string;
        reference: string;
        registeredName: string;
        workspaceName: string;
        industry: string;
        website: string | null;
        submittedAt: string;
        status: RequestStatus;
    }[];
};

const STATUS_FILTERS: { value: "" | RequestStatus; label: string }[] = [
    { value: "", label: "All statuses" },
    { value: "submitted", label: "Pending" },
    { value: "needs_info", label: "Info requested" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
];

const shortDate = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric" });
const dayLabel = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", timeZone: "UTC" });

/**
 * Figma "Account Verification Portal" (239:2954): requests received over 30 days, the numbers that
 * matter, then every request with search and a status filter. Pending requests first by default.
 */
export const VerificationDashboard = () => {
    const [data, setData] = useState<Dashboard | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [query, setQuery] = useState("");
    const [status, setStatus] = useState<"" | RequestStatus>("");
    const searchId = useId();
    const statusId = useId();

    useEffect(() => {
        const controller = new AbortController();
        // Wait for a pause in typing before searching
        const timer = setTimeout(
            async () => {
                const params = new URLSearchParams();
                if (query.trim()) params.set("q", query.trim());
                if (status) params.set("status", status);
                const response = await fetch(`/api/staff/requests?${params}`, { credentials: "same-origin", signal: controller.signal }).catch(() => null);
                if (controller.signal.aborted) return;
                if (!response?.ok) return setLoadError("Couldn't load requests. Refresh to try again.");
                setLoadError(null);
                setData(await response.json());
            },
            query ? 250 : 0,
        );
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query, status]);

    const filtered = !!query.trim() || !!status;

    return (
        <>
            <PageHeader title="Account verification" />
            <div className="flex flex-col gap-2 px-8 pt-6 pb-10">
                {loadError && <p className="px-6 text-sm text-danger-600">{loadError}</p>}

                {/* Last 30 days */}
                <section aria-label="Last 30 days" className="flex flex-col gap-6 px-6">
                    <div className="flex flex-col gap-5 py-2">
                        <p className="text-sm text-neutral-700">Requests received • 30 days • {data?.stats.received ?? "–"}</p>
                        <RequestsChart daily={data?.daily ?? []} />
                    </div>
                    <dl className="flex max-w-[628px]">
                        {(
                            [
                                ["Pending requests", data?.stats.pending],
                                ["Approved - 30 days", data?.stats.approved],
                                ["Rejected - 30 days", data?.stats.rejected],
                            ] as const
                        ).map(([label, value], i) => (
                            <div
                                key={label}
                                className={cx("flex min-w-0 flex-1 flex-col gap-2 border-b border-neutral-100 px-4 pt-3 pb-6", i === 1 && "border-x")}
                            >
                                <dt className="truncate text-sm text-neutral-500">{label}</dt>
                                <dd className="text-lg/[26px] font-semibold tracking-[-0.32px] text-neutral-900">{value ?? "–"}</dd>
                            </div>
                        ))}
                    </dl>
                </section>

                {/* All requests (Figma "Card header", "Filters bar", table) */}
                <section aria-labelledby={`${searchId}-title`} className="flex flex-col">
                    <div className="flex flex-col gap-0.5 border-b border-neutral-100 px-6 pt-5 pb-5">
                        <h2 id={`${searchId}-title`} className="text-sm font-medium tracking-[-0.28px] text-neutral-950">
                            All verification requests
                        </h2>
                        <p className="text-sm text-neutral-500">See all verification requests and their status here</p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 px-6 py-3">
                        <div className="flex h-9 w-full max-w-[280px] items-center gap-2 rounded-xs bg-white pl-3 shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 ring-neutral-200 ring-inset focus-within:ring-2 focus-within:ring-graphite-500">
                            <SearchIcon size={16} weight={1.5} className="shrink-0 text-neutral-500" />
                            <label htmlFor={searchId} className="sr-only">
                                Search by company, CAC number or website
                            </label>
                            <input
                                id={searchId}
                                type="search"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="Search"
                                className="h-full min-w-0 flex-1 bg-transparent pr-3 text-sm text-neutral-900 outline-none placeholder:text-neutral-500"
                            />
                        </div>
                        <div className="relative">
                            <label htmlFor={statusId} className="sr-only">
                                Status
                            </label>
                            <select
                                id={statusId}
                                value={status}
                                onChange={(event) => setStatus(event.target.value as "" | RequestStatus)}
                                className="h-9 cursor-pointer appearance-none rounded-xs bg-white pr-9 pl-3 text-sm font-semibold text-neutral-600 shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 ring-neutral-200 outline-none ring-inset focus:ring-2 focus:ring-graphite-500"
                            >
                                {STATUS_FILTERS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <ChevronDownIcon
                                size={16}
                                weight={1.5}
                                className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-neutral-500"
                            />
                        </div>
                    </div>

                    {data && data.requests.length === 0 ? (
                        <p className="px-6 py-10 text-center text-sm text-neutral-500">
                            {filtered
                                ? "No requests match. Try another search or status."
                                : "No requests yet. They'll appear here as companies ask for full access."}
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[860px] text-left text-sm">
                                <thead>
                                    <tr className="h-11 border-b border-neutral-100 text-xs/[18px] font-semibold text-neutral-500">
                                        <th className="w-full px-6 font-semibold whitespace-nowrap">Company name</th>
                                        <th className="min-w-[160px] px-6 font-semibold whitespace-nowrap">Industry</th>
                                        <th className="min-w-[180px] px-6 font-semibold whitespace-nowrap">Website</th>
                                        <th className="min-w-[160px] px-6 font-semibold whitespace-nowrap">Date requested</th>
                                        <th className="min-w-[140px] px-6 font-semibold whitespace-nowrap">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data?.requests.map((request) => (
                                        // The company name's link covers the whole row
                                        <tr
                                            key={request.id}
                                            className="relative h-[72px] border-b border-neutral-100 text-neutral-600 transition-colors duration-100 ease-linear hover:bg-neutral-50"
                                        >
                                            <td className="max-w-[480px] min-w-[200px] px-6 py-3" title={request.registeredName}>
                                                <Link
                                                    href={`/staff/requests/${request.id}`}
                                                    className="line-clamp-2 text-neutral-800 outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus-ring"
                                                >
                                                    {request.registeredName}
                                                </Link>
                                                <span className="block text-xs text-neutral-500">{request.reference}</span>
                                            </td>
                                            <td className="px-6">{request.industry}</td>
                                            <td className="max-w-[180px] truncate px-6" title={request.website ?? undefined}>
                                                {request.website ?? "—"}
                                            </td>
                                            <td className="px-6 whitespace-nowrap">{shortDate.format(new Date(request.submittedAt))}</td>
                                            <td className="px-6">
                                                <StatusBadge status={request.status} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </>
    );
};

/** One bar per day for the last 30 days (Figma "Line and bar chart": 120px tall, 16px bars). */
const RequestsChart = ({ daily }: { daily: Dashboard["daily"] }) => {
    const max = Math.max(1, ...daily.map((d) => d.count));
    const total = daily.reduce((sum, d) => sum + d.count, 0);
    const busiest = daily.reduce<Dashboard["daily"][number] | null>((best, d) => (d.count && (!best || d.count > best.count) ? d : best), null);
    const summary = busiest
        ? `${total} requests received in the last 30 days; the most in one day was ${busiest.count}, on ${dayLabel.format(new Date(busiest.day))}`
        : "No requests received in the last 30 days";
    return (
        <div role="img" aria-label={summary} className="flex h-[120px] w-full max-w-[628px] items-end justify-between px-3">
            {daily.map((d) => (
                <div
                    key={d.day}
                    title={`${dayLabel.format(new Date(d.day))}: ${d.count} ${d.count === 1 ? "request" : "requests"}`}
                    className="flex h-full w-4 items-end"
                >
                    {d.count > 0 && <div className="w-full rounded-t-[2px] bg-graphite-300" style={{ height: `${Math.max(8, (d.count / max) * 100)}%` }} />}
                </div>
            ))}
        </div>
    );
};
