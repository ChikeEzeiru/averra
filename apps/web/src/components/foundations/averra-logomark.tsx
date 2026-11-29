import { cx } from "@/utils/cx";

/**
 * Averra logomark, layered exactly as the Figma "Logomark" component:
 * white tile + vertical light/dark gradient, faint grid, top reflection, and the
 * mark (flipped vertically, as in the design). Rendered at 24px in the app shell.
 */
export const AverraLogomark = ({ className }: { className?: string }) => (
    <div className={cx("flex size-6 shrink-0", className)} role="img" aria-label="Averra">
        {/* Figma's 0.2px stroke is an inside stroke: drawn as an inset ring below so it takes no layout space. */}
        <div className="relative h-full min-w-px flex-1 overflow-clip rounded-[6px] shadow-[0px_1px_1px_-0.5px_rgba(0,0,0,0.13),0px_1px_3px_0px_rgba(0,0,0,0.1),0px_1px_2px_0px_rgba(0,0,0,0.06)]">
            <div
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-[6px]"
                style={{
                    backgroundImage:
                        "linear-gradient(180deg, rgba(255, 255, 255, 0.2) 0%, rgba(0, 0, 0, 0.2) 100%), linear-gradient(90deg, rgb(255, 255, 255) 0%, rgb(255, 255, 255) 100%)",
                }}
            />
            <div className="absolute inset-[-0.2px]">
                <img src="/brand/logomark-grid.svg" alt="" width={24} height={24} className="absolute inset-0 block size-full max-w-none" />
            </div>
            <div className="absolute top-[calc(21.88%-0.11px)] bottom-[calc(71.88%+0.09px)] left-1/2 w-[6px] -translate-x-1/2">
                <img src="/brand/logomark-reflection.svg" alt="" width={6} height={1.5} className="absolute inset-0 block size-full max-w-none" />
            </div>
            <div
                className="absolute top-[calc(50%+0.5px)] right-[calc(16.67%-0.13px)] left-[calc(20.83%-0.12px)] flex aspect-[16.149768829345703/16.14590072631836] -translate-y-1/2 items-center justify-center"
                style={{ containerType: "size" }}
            >
                <div className="h-[100cqh] w-[100cqw] flex-none -scale-x-100 -rotate-180">
                    <div className="relative size-full">
                        <img src="/brand/logomark-mark.svg" alt="" width={15} height={15} className="absolute inset-0 block size-full max-w-none" />
                    </div>
                </div>
            </div>
            <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0px_-0.5px_0.5px_0px_rgba(0,0,0,0.1)]" />
            <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_0.2px_rgba(0,0,0,0.12)]" />
        </div>
    </div>
);
