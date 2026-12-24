import type { Metadata } from "next";
import { TeamPage } from "@/components/application/team/team-page";

export const metadata: Metadata = { title: "Team · Averra admin" };

export default function Page() {
    return <TeamPage title="Team" />;
}
