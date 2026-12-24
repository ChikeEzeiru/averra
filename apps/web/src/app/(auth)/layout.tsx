import { Newsreader } from "next/font/google";
import { AuthShell } from "@/components/application/auth/auth-shell";

// The testimonial's serif (Figma "App Login/Signup Shell alt").
const newsreader = Newsreader({ variable: "--font-newsreader", subsets: ["latin"], weight: ["600"], display: "swap" });

/**
 * Shared shell for login, sign-up, email verification and invites (Figma "App Login/Signup Shell alt",
 * 256:13632 and 261:15635). Because it's a layout, moving between those pages keeps the panel mounted;
 * only the form column (children) swaps.
 *
 * ≥1000px (split:): a full-height 520px form column on the page's grey (padding 56 top, 48 sides and
 *   bottom; the legal note pinned to the bottom), and a white panel filling the rest, 12px in from the
 *   top, right and bottom. It's the app's own frame, so the hand-off into the app only moves one edge.
 * <1000px: white page, a small brand row, and the form in one column up to 560px wide; no panel.
 */
export default function AuthLayout({ children }: LayoutProps<"/">) {
    return (
        <div className={newsreader.variable}>
            <AuthShell>{children}</AuthShell>
        </div>
    );
}
