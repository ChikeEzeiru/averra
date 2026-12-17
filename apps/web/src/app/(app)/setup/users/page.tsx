import type { Metadata } from "next";
import { TeamPage } from "@/components/application/team/team-page";

export const metadata: Metadata = { title: "Users · Averra" };

export default function UsersPage() {
    return <TeamPage />;
}
