import { hc } from "hono/client";
import type { AppType } from "@averra/api";

// Set EXPO_PUBLIC_API_URL in apps/mobile/.env (use your machine's LAN IP on a physical device)
const baseUrl = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8787";

export const api = hc<AppType>(baseUrl);
