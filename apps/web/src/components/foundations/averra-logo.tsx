import type { CSSProperties } from "react";
import { cx } from "@/utils/cx";

/**
 * Averra logo lockup (Figma node 165:10869), designed at a 22px type size:
 * a tightly cropped 21×20 mark, a 2px gap, and the lowercase "averra" logotype in
 * Google Sans Flex semibold, 24px line height, −0.48px tracking (ss01 "a" is on app-wide).
 *
 * Everything is in em relative to that 22px, so the lockup scales as one unit:
 * `<AverraLogo size={22} />` is the Figma size; any other size keeps the same proportions.
 */
const BASE = 22;
const em = (px: number) => `${px / BASE}em`;

export const AverraLogo = ({ size = BASE, className }: { size?: number; className?: string }) => (
    <div
        className={cx("flex shrink-0 items-center", className)}
        style={{ fontSize: size, gap: em(2) } as CSSProperties}
        role="img"
        aria-label="Averra"
    >
        <div className="relative shrink-0" style={{ width: em(21), height: em(20) }} aria-hidden>
            {/* The SVG's stroke overhangs its 21×20 box slightly, as in Figma */}
            <img
                src="/brand/logo-lockup-mark.svg"
                alt=""
                width={21}
                height={20}
                className="absolute inset-[-0.63%_-0.72%_-0.63%_-0.73%] block size-full max-w-none"
            />
        </div>
        <span className="font-semibold whitespace-nowrap text-black" style={{ lineHeight: em(24), letterSpacing: em(-0.48) }} aria-hidden>
            averra
        </span>
    </div>
);
