import { itemMetadata, itemPage } from "@/components/application/app-shell/section-item-page";

// Rendered per request (not pre-built) so the app layout can read the saved sidebar choice.
export const generateMetadata = itemMetadata("/customers");
export default itemPage("/customers");
