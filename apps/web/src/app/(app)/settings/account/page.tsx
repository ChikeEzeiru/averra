import type { Metadata } from "next";

export const metadata: Metadata = { title: "Account settings · Averra" };

/** Personal settings (as opposed to /settings, the workspace's). Sections are placeholders for now. */
const SECTIONS = [
    { title: "Profile", description: "Your name, photo and work email." },
    { title: "Password", description: "Change your password." },
    { title: "Notification preferences", description: "Choose what you're notified about, and how." },
];

export default function AccountSettingsPage() {
    return (
        <div className="flex flex-col gap-6 p-6">
            <div className="flex flex-col gap-1">
                <h1 className="text-lg/[26px] font-semibold tracking-[-0.32px] text-neutral-950">Account settings</h1>
                <p className="text-sm text-neutral-600">Settings for you personally. Workspace settings are under Settings.</p>
            </div>
            <div className="flex max-w-2xl flex-col divide-y divide-neutral-200 rounded-xs ring-1 ring-neutral-200">
                {SECTIONS.map((s) => (
                    <section key={s.title} className="flex flex-col gap-0.5 p-4">
                        <h2 className="text-sm font-medium text-neutral-900">{s.title}</h2>
                        <p className="text-sm text-neutral-600">{s.description}</p>
                        <p className="text-xs text-neutral-500">Not built yet.</p>
                    </section>
                ))}
            </div>
        </div>
    );
}
