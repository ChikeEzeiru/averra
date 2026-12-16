/**
 * Which keyboard the person is on, for shortcut keys and their labels.
 * - "mac": Apple devices — shortcuts use ⌘ (Command).
 * - "other": Windows, Linux, ChromeOS — shortcuts use Ctrl.
 *
 * Plain module (no "use client"), so the server layout can detect it from the request
 * and the first paint already shows the right keys.
 */
export type Platform = "mac" | "other";

const APPLE = /mac|iphone|ipad|ipod/i;

/**
 * Detect from request headers. Prefers the `Sec-CH-UA-Platform` client hint
 * (sent by Chromium browsers, e.g. "macOS" or "Windows"), then falls back to the
 * User-Agent ("Macintosh", "iPhone", …) for Safari and Firefox.
 */
export const platformFromHeaders = (chPlatform: string | null, userAgent: string | null): Platform => {
    if (chPlatform) return APPLE.test(chPlatform) || /ios/i.test(chPlatform) ? "mac" : "other";
    return userAgent && APPLE.test(userAgent) ? "mac" : "other";
};

/** Detect in the browser, as a check on the server's guess. */
export const platformFromNavigator = (): Platform => {
    const nav = navigator as Navigator & {
        userAgentData?: { platform?: string };
    };
    const hint = nav.userAgentData?.platform || nav.platform || nav.userAgent;
    return APPLE.test(hint) || /ios/i.test(hint) ? "mac" : "other";
};
