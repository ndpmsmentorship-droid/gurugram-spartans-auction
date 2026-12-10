import type { NextConfig } from "next";

// Served under www.ndpms.in/spartansscout (a rewrite on the ndpms.in LMS proxies
// that path to this deployment, which also serves everything under the same
// basePath). basePath auto-prefixes Link/redirect/assets.
const nextConfig: NextConfig = {
  basePath: "/spartansscout",
  // The owners' portal is also served through playfulventures.co.in/owners (a proxy rewrite on the
  // playful-site project) and www.ndpms.in/spartansscout. Server actions (login, admin forms) posted
  // from those hosts arrive here with a different Host, so Next must accept their Origin.
  experimental: {
    serverActions: { allowedOrigins: ["playfulventures.co.in", "www.playfulventures.co.in", "www.ndpms.in", "ndpms.in"] },
  },
  // Also served on its own subdomain, sdll.playfulventures.co.in (no rewrite
  // there), so the bare host forwards to the app. ndpms.in only proxies
  // /spartansscout here, so this never fires for it.
  // Pictures (owner photos, logos, crests): kept an hour, then refreshed in the background, instead of
  // re-checked on every visit (Vercel's default max-age=0) (Nikhil, 11 Dec 2026).
  async headers() {
    return [{ source: "/brand/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=604800" }] }];
  },
  async redirects() {
    return [
      { source: "/", destination: "/spartansscout", basePath: false, permanent: false },
      // Season 2 registration lives on playfulventures.co.in (selfie, ₹1,000 UPI
      // fee, T&C v2); the old form here would skip all of that.
      { source: "/register", destination: "https://playfulventures.co.in/register", permanent: false },
    ];
  },
  // Player headshots live on the SCCL dashboard, which sends
  // Cross-Origin-Resource-Policy: same-origin (blocks direct <img> embedding).
  // Routing them through next/image re-serves them from our own origin.
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "sarda-corporate-league.anantanity.com",
        pathname: "/public/**",
      },
      // SDLL registration photos (import-sdll.mts) live on these two hosts.
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/dlz7ypjrl/**",
      },
      {
        protocol: "https",
        hostname: "media.cricheroes.in",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
