/**
 * Shown across the top of the app while the workspace is in sandbox mode (not yet approved by the
 * Averra team). Like Stripe's test-mode strip: always visible, so nobody mistakes demo data for real.
 * The "Request full access" action is added with the request form.
 */
export const SandboxBanner = () => (
    <div role="status" className="flex shrink-0 items-center justify-center gap-2 bg-amber-50 px-4 py-1.5 text-center text-xs text-amber-900">
        <span className="rounded-xs bg-amber-200 px-1.5 py-px font-semibold tracking-wide uppercase">Sandbox</span>
        <span>You&rsquo;re exploring Averra with demo data. Your live workspace opens once the Averra team approves your company.</span>
    </div>
);
