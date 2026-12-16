import { redirectToSectionLanding } from "@/components/application/app-shell/section-redirect";

/** No page of its own: opens Setup's last-visited item, else its first. */
export default async function SetupIndex() {
    return redirectToSectionLanding("/setup");
}
