"use client";

import { useEffect, useState } from "react";
import { Link } from "react-aria-components";
import { PageHeader } from "@/components/application/app-shell/page-header";

type RequestEvent = {
    id: string;
    kind: "submitted" | "resubmitted" | "info_requested" | "approved" | "rejected";
    message: string | null;
    createdAt: string;
    actor: string | null;
    requestId: string;
    reference: string;
    company: string;
};

/** An Averra admin cleared a teammate's two-step sign-in. */
type ResetEvent = { id: string; kind: "two_step_reset"; createdAt: string; actor: string; person: string | null };

type ActivityEvent = RequestEvent | ResetEvent;

/** The words before and after the company's name. */
const WHAT: Record<RequestEvent["kind"], [string, string]> = {
    submitted: ["sent a request for", ""],
    resubmitted: ["sent more details for", ""],
    info_requested: ["asked", " for more information"],
    approved: ["approved", ""],
    rejected: ["rejected", ""],
};

const dateTime = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });

const RequestSummary = ({ event }: { event: RequestEvent }) => (
    <>
        <p className="text-neutral-800">
            {event.actor ?? "Someone"} {WHAT[event.kind][0]}{" "}
            <Link
                href={`/staff/requests/${event.requestId}`}
                className="rounded-xs font-medium underline-offset-2 outline-focus-ring hover:underline focus-visible:outline-2"
            >
                {event.company}
            </Link>
            {WHAT[event.kind][1]}
        </p>
        {/* The full message is on the request page */}
        {event.message && <p className="mt-1 line-clamp-2 whitespace-pre-line wrap-anywhere text-neutral-600">&ldquo;{event.message}&rdquo;</p>}
    </>
);

/** Who did what, newest first: the record of every staff decision, and of two-step resets on the team. */
export const ActivityLog = () => {
    const [events, setEvents] = useState<ActivityEvent[] | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);

    useEffect(() => {
        void (async () => {
            const response = await fetch("/api/staff/activity", { credentials: "same-origin" }).catch(() => null);
            if (!response?.ok) return setLoadError("Couldn't load activity. Refresh to try again.");
            setEvents(((await response.json()) as { events: ActivityEvent[] }).events);
        })();
    }, []);

    return (
        <>
            <PageHeader title="Activity" />
            <div className="flex flex-col px-8 pt-6 pb-10">
                {loadError && <p className="text-sm text-danger-600">{loadError}</p>}
                {events?.length === 0 && <p className="text-sm text-neutral-500">Nothing yet. Requests and decisions will show up here.</p>}
                {!!events?.length && (
                    <table className="w-full max-w-5xl text-left text-sm">
                        <thead>
                            <tr className="h-11 border-b border-neutral-100 text-xs/[18px] font-semibold text-neutral-500">
                                <th className="w-[200px] px-6 font-semibold">When</th>
                                <th className="px-6 font-semibold">What happened</th>
                                <th className="w-[160px] px-6 font-semibold">Reference</th>
                            </tr>
                        </thead>
                        <tbody>
                            {events.map((event) => (
                                <tr key={event.id} className="border-b border-neutral-100 align-top text-neutral-600">
                                    <td className="px-6 py-4 whitespace-nowrap">{dateTime.format(new Date(event.createdAt))}</td>
                                    <td className="px-6 py-4">
                                        {event.kind === "two_step_reset" ? (
                                            <p className="text-neutral-800">
                                                {event.actor} reset two-step sign-in for {event.person ?? "a teammate"}
                                            </p>
                                        ) : (
                                            <RequestSummary event={event} />
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">{event.kind === "two_step_reset" ? "–" : event.reference}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </>
    );
};
