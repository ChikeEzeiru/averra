import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  // Dev-only "N" badge: bottom-left would cover the sidebar's bottom items (Settings, Tools).
  devIndicators: { position: "bottom-right" },
  // cacheComponents / partialPrefetching are off: not yet fully supported by OpenNext on Cloudflare
  transpilePackages: ["@averra/api"],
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
