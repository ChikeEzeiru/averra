import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

/** The API Worker. Locally `wrangler dev` on :8787. */
const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8787";

const nextConfig: NextConfig = {
  // Dev-only "N" badge: bottom-left would cover the sidebar's bottom items (Settings, Tools).
  devIndicators: { position: "bottom-right" },
  // cacheComponents / partialPrefetching are off: not yet fully supported by OpenNext on Cloudflare
  transpilePackages: ["@averra/api"],
  // The API Worker answers under this app's own origin, so sign-in cookies are first-party.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

// Exposes Cloudflare bindings (getCloudflareContext) during `next dev`
initOpenNextCloudflareForDev();
