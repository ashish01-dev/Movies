import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// Enables local Cloudflare bindings in `next dev` only. Keeping this out of
// production builds also avoids booting Miniflare inside Next's build workers.
if (process.env.NODE_ENV === "development") initOpenNextCloudflareForDev();

const isProd = process.env.NODE_ENV === "production";

// The Content-Security-Policy is set per request in proxy.ts so every page
// gets a fresh script nonce (no 'unsafe-inline' for scripts).
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  ...(isProd
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
    : []),
];

const nextConfig: NextConfig = {
  // Don't advertise the framework/version fingerprint.
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ["lucide-react"],
    // Dynamic pages cannot be shared-cached because of the per-request CSP
    // nonce. Keep visited RSC payloads in the client router cache briefly so
    // back/forward and repeat navigation stay instant.
    staleTimes: {
      dynamic: 30,
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [60, 70, 75, 85, 88, 90],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "image.tmdb.org",
        pathname: "/t/p/**",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        // The bundled Open Cinema artwork is content-stable and unhashed.
        source: "/media/artwork/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
