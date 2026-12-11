import type { NextConfig } from "next";

// Product photos uploaded in the admin are served from Cloudflare R2.
const photoHost = process.env.R2_PUBLIC_URL ? new URL(process.env.R2_PUBLIC_URL) : null;

const nextConfig: NextConfig = {
  images: {
    // Product photos, and the home page photo (Admin → Content → Home page).
    remotePatterns: photoHost
      ? ["/products/**", "/home/**"].map((pathname) => ({ protocol: "https" as const, hostname: photoHost.hostname, pathname }))
      : [],
  },
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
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
