import { redirect } from "next/navigation";
import { LogoWireframe } from "@/components/application/auth/logo-wireframe";
import { AverraLogo } from "@/components/foundations/averra-logo";
import { AverraLogomark } from "@/components/foundations/averra-logomark";
import { getAccount } from "@/lib/session";

/**
 * Shared shell for /login and /signup. Because it's a layout, switching between the two
 * pages keeps the card and brand panel mounted; only the form side (children) swaps.
 *
 * Layout rules come from Attio's sign-in source (media query `(max-width: 999.98px)`),
 * minus the brand row above the card, per the Averra Figma frame:
 * ≥1000px (split:): page min-height round(down, max(720px, 100dvh), 2px), padding 32/24/32 (Attio uses 84 at the bottom, but that balanced its logo row, which we dropped),
 *   max width 1392, card fills the height (max 856) with columns minmax(420px, 35%) / 1fr,
 *   form side padding 40/32/32.
 * <1000px: page min-height 100dvh, padding 24/16/16, max width 560, small brand row,
 *   no card (single column), form side padding 0/4.
 * Both: form content has a further 8px inset.
 */
export default async function AuthLayout({ children }: LayoutProps<"/">) {
    // Already signed in: straight to the app.
    if (await getAccount()) redirect("/");

    return (
        <div className="flex min-h-dvh w-[round(down,100%,2px)] flex-col items-center bg-white px-4 pt-6 pb-4 split:min-h-[round(down,max(720px,100dvh),2px)] split:bg-neutral-50 split:px-6 split:py-8">
            <div className="flex w-full max-w-[560px] flex-1 flex-col split:max-w-[1392px] split:justify-center">
                {/* Brand row: only on narrow screens, where the brand panel is hidden */}
                <header className="flex shrink-0 justify-center pb-6 split:hidden">
                    <AverraLogo />
                </header>

                <main className="relative flex w-full flex-1 flex-col split:grid split:max-h-[856px] split:grid-cols-[minmax(420px,round(down,35%,1px))_minmax(0,1fr)] split:overflow-hidden split:rounded-xs split:border split:border-neutral-200 split:bg-white">
                    {/* Form side */}
                    <section className="flex min-w-0 flex-1 flex-col px-1 split:px-8 split:pt-10 split:pb-8">
                        <div className="flex flex-1 flex-col justify-between gap-10 p-2">{children}</div>
                    </section>

                    {/* Brand panel (Figma "Testimonial card with shader bg") */}
                    <section className="relative hidden flex-col items-center justify-center gap-8 overflow-clip border-l border-neutral-200 bg-graphite-100 p-6 split:flex">
                        <LogoWireframe className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                        <AverraLogomark className="relative size-8" />
                        <figure className="relative flex w-full flex-col items-center gap-8 text-center">
                            <blockquote className="text-2xl/8 font-medium tracking-[-0.48px] text-balance text-neutral-900">
                                &ldquo;The app helps me access accurate data, track the exact locations of sales reps, and monitor the efficiency of their daily
                                sales.&rdquo;
                            </blockquote>
                            <figcaption className="flex flex-col items-center gap-1">
                                <span className="text-base/6 font-semibold text-neutral-700">Frederick</span>
                                <span className="text-sm text-neutral-600">Head of Sales, HC Foods</span>
                            </figcaption>
                        </figure>
                    </section>
                </main>
            </div>
        </div>
    );
}
