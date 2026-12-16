import { redirectToSectionLanding } from "@/components/application/app-shell/section-redirect";

/** No page of its own: opens this section's last-visited item, else its first. */
export default async function SectionIndex() {
    return redirectToSectionLanding("/inventory");
}
