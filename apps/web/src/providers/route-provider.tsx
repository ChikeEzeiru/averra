"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { RouterProvider } from "react-aria-components";

declare module "react-aria-components" {
    interface RouterConfig {
        routerOptions: NonNullable<Parameters<ReturnType<typeof useRouter>["push"]>[1]>;
    }
}

/** Lets react-aria Links (and Untitled UI components built on them) navigate client-side with the Next router. */
export const RouteProvider = ({ children }: { children: ReactNode }) => {
    const router = useRouter();
    return <RouterProvider navigate={router.push}>{children}</RouterProvider>;
};
