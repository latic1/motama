import type { NextConfig } from "next";
import { normalizePhotoPublicUrl } from "./app/lib/photo-public-url";

// Product photos uploaded in the admin are served from Cloudflare R2.
const photoPublicUrl = normalizePhotoPublicUrl(process.env.R2_PUBLIC_URL);
const photoHost = photoPublicUrl ? new URL(photoPublicUrl) : null;
// Hostinger keeps each deployment in its own hbuilds/versions/<id> directory.
const cwdParts = process.cwd().split(/[\\/]/);
const hbuildsIndex = cwdParts.lastIndexOf("hbuilds");
const hostingerDeploymentId =
  hbuildsIndex >= 0 && cwdParts[hbuildsIndex + 1] === "versions" ? cwdParts[hbuildsIndex + 2] : undefined;

const nextConfig: NextConfig = {
  deploymentId: process.env.NEXT_DEPLOYMENT_ID || hostingerDeploymentId,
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
};

export default nextConfig;
