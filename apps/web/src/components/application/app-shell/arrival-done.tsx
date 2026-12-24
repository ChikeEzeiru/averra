"use client";

import { useEffect } from "react";
import { ARRIVE_COOKIE } from "@/components/application/auth/arrival";

/** Clears the one-time "just arrived" flag, so a reload doesn't fade the app in again. */
export const ArrivalDone = () => {
    useEffect(() => {
        document.cookie = `${ARRIVE_COOKIE}=; path=/; max-age=0; samesite=lax`;
    }, []);
    return null;
};
