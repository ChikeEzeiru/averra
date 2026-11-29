import type { ReactNode } from "react";
import { Header } from "./header";
import { Sidebar } from "./sidebar";

/**
 * Averra app shell (Figma: App Shell, node 27:2705).
 * 64px icon sidebar on neutral-50; white body panel inset 8px on top/right/bottom.
 */
export const AppShell = ({ children }: { children: ReactNode }) => (
    <div className="min-h-dvh bg-neutral-50">
        <Sidebar />
        <div className="py-2 pr-2 pl-16">
            <div className="flex h-[calc(100dvh-1rem)] flex-col overflow-clip rounded-xs bg-white">
                <Header />
                <main className="min-h-px w-full flex-1 overflow-y-auto">{children}</main>
            </div>
        </div>
    </div>
);
