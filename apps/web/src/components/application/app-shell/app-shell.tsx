import type { ReactNode } from "react";
import { cx } from "@/utils/cx";
import { ArrivalDone } from "./arrival-done";
import type { Account } from "@/lib/session";
import { ContextDrawer } from "./context-drawer";
import { Header } from "./header";
import { PageCrumbsProvider } from "./page-header";
import type { Platform } from "./platform";
import { AccessWatcher } from "./access-watcher";
import { accessStatusFor, SandboxBanner } from "./sandbox-banner";
import { PlatformProvider } from "./shortcuts";
import { Sidebar } from "./sidebar";
import type { LastItems } from "./sidebar-cookie";
import { SidebarProvider } from "./sidebar-state";

/**
 * Averra app shell (Figma: App Shell, node 27:2705; Expanded Sidebar frames 122:3579 …).
 * Row of: 64px icon rail, the section's 240px context drawer (when it has one), and the
 * white body panel inset 8px on top/right/bottom — all on neutral-50.
 */
export const AppShell = ({
  account,
  children,
  initialCollapsed,
  initialLastItems,
  initialPlatform,
  arriving = false,
}: {
  account: Account;
  children: ReactNode;
  initialCollapsed: boolean | null;
  initialLastItems: LastItems;
  initialPlatform: Platform;
  /** Just signed in or verified: the auth panel has morphed into the page panel, so fade everything else in around it. */
  arriving?: boolean;
}) => (
  <PlatformProvider initialPlatform={initialPlatform}>
    <SidebarProvider
      initialCollapsed={initialCollapsed}
      initialLastItems={initialLastItems}
      userId={account.user.id}
      distributorsEnabled={account.workspace.distributorsEnabled}
    >
      <PageCrumbsProvider>
        <div
          className={cx(
            "flex min-h-dvh bg-neutral-50",
            // Rail and drawer fade in; the white panel is already in place
            arriving &&
              "[&>*:not(:last-child)]:animate-in [&>*:not(:last-child)]:fade-in [&>*:not(:last-child)]:duration-300 [&>*:not(:last-child)]:ease-out",
          )}
        >
          {arriving && <ArrivalDone />}
          <Sidebar />
          <ContextDrawer />
          <div className="min-w-0 flex-1 py-2 pr-2">
            <div
              className={cx(
                "flex h-[calc(100dvh-1rem)] flex-col overflow-clip rounded-xs bg-white",
                // …and so does what's inside the panel
                arriving && "*:animate-in *:fade-in *:duration-300 *:ease-out",
              )}
            >
              <Header account={account} />
              {account.workspace.mode === "sandbox" && (
                <>
                  <SandboxBanner
                    status={accessStatusFor(account.workspace.access)}
                  />
                  {/* Updates the banner when the Averra team decides, without a reload */}
                  <AccessWatcher
                    mode={account.workspace.mode}
                    access={account.workspace.access}
                  />
                </>
              )}
              <main className="min-h-px w-full flex-1 overflow-y-auto">
                {children}
              </main>
            </div>
          </div>
        </div>
      </PageCrumbsProvider>
    </SidebarProvider>
  </PlatformProvider>
);
