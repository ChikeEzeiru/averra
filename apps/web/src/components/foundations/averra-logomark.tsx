import { cx } from "@/utils/cx";

/**
 * Averra logomark: Figma "Logo II" (the angular "A" mark, no tile).
 * 24px by default (sidebar, narrow sign-in header); pass a size class to change it.
 */
export const AverraLogomark = ({ className }: { className?: string }) => (
    <img src="/brand/logo-mark.svg" alt="Averra" width={32} height={32} className={cx("block size-6 shrink-0", className)} />
);
