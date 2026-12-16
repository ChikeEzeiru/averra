import type { Metadata } from "next";
import { PageHeader } from "@/components/application/app-shell/page-header";

export const metadata: Metadata = { title: "Account settings · Averra" };

/** Personal settings (as opposed to /settings, the workspace's). Sections are placeholders for now. */
const SECTIONS = [
  { title: "Profile", description: "Your name, photo and work email." },
  { title: "Password", description: "Change your password." },
  {
    title: "Notification preferences",
    description: "Choose what you're notified about, and how.",
  },
];

export default function AccountSettingsPage() {
  return (
    <>
      <PageHeader title="Account settings" />
      <div className="flex flex-col gap-6 px-8 pt-2 pb-8">
        <p className="text-sm text-neutral-600">
          Settings for you personally. Workspace settings are under Settings.
        </p>
        <div className="flex max-w-2xl flex-col divide-y divide-neutral-200 rounded-xs ring-1 ring-neutral-200">
          {SECTIONS.map((s) => (
            <section key={s.title} className="flex flex-col gap-0.5 p-4">
              <h2 className="text-sm font-medium text-neutral-900">
                {s.title}
              </h2>
              <p className="text-sm text-neutral-600">{s.description}</p>
              <p className="text-xs text-neutral-500">Not built yet.</p>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
