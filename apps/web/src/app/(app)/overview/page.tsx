import { redirect } from "next/navigation";

/** Overview's tab is the home page; its items live under /overview/… */
export default function OverviewIndex() {
    redirect("/");
}
