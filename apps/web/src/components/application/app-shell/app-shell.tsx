import type { ReactNode } from "react";
import { ContextDrawer } from "./context-drawer";
import { Header } from "./header";
import type { Platform } from "./platform";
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
  children,
  initialCollapsed,
  initialLastItems,
  initialPlatform,
}: {
  children: ReactNode;
  initialCollapsed: boolean | null;
  initialLastItems: LastItems;
  initialPlatform: Platform;
}) => (
  <PlatformProvider initialPlatform={initialPlatform}>
    <SidebarProvider
      initialCollapsed={initialCollapsed}
      initialLastItems={initialLastItems}
    >
      <div className="flex min-h-dvh bg-neutral-50">
        <Sidebar />
        <ContextDrawer />
        <div className="min-w-0 flex-1 py-2 pr-2">
          <div className="flex h-[calc(100dvh-1rem)] flex-col overflow-clip rounded-xs bg-white">
            <Header />
            <main className="min-h-px w-full flex-1 overflow-y-auto">
              {children}
            </main>
          </div>
        </div>
      </div>
    </SidebarProvider>
  </PlatformProvider>
);
