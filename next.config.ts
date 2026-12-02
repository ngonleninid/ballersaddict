import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static site on Cloudflare Pages: `next build` writes the deployable files to `out/`.
  output: "export",
  // `cacheComponents` and `partialPrefetching` (PPR) are not supported in export mode, and
  // nothing here is dynamic, so there is no shell to stream.
  // The default image loader needs a server. The artwork is already WebP, so serve it as is.
  images: { unoptimized: true },
  experimental: {
    // Offline detection, retry of failed framework requests and `useOffline`.
    useOffline: true,
  },
  // The dev server is also reached through the Cloudflare tunnel.
  allowedDevOrigins: ["ba.yorhagarden.xyz"],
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
