import type { NextConfig } from "next";
import { blobBaseUrl } from "./src/lib/storage/blob-url";

const isDev = process.env.NODE_ENV !== "production";

/** Public origin of uploaded photos when they live in Vercel Blob or an S3 bucket. */
const mediaBase =
  process.env.STORAGE_DRIVER === "blob"
    ? blobBaseUrl()
    : process.env.STORAGE_DRIVER === "s3"
      ? (process.env.S3_PUBLIC_URL ?? null)
      : null;
const mediaUrl = mediaBase ? new URL(mediaBase) : null;

const csp = [
  "default-src 'self'",
  // Next.js inlines its bootstrap scripts; nonces would force every page to be dynamic.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${mediaUrl ? ` ${mediaUrl.origin}` : ""} https://lh3.googleusercontent.com`,
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "form-action 'self' https://accounts.google.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  output: "standalone",
  poweredByHeader: false,
  agentRules: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    localPatterns: [{ pathname: "/media/**" }],
    qualities: [75, 85],
    remotePatterns: mediaUrl
      ? [
          {
            protocol: mediaUrl.protocol.replace(":", "") as "http" | "https",
            hostname: mediaUrl.hostname,
            pathname: `${mediaUrl.pathname.replace(/\/$/, "")}/**`,
          },
        ]
      : [],
  },
  experimental: {
    // Fewer build workers on low-memory machines, e.g. NEXT_BUILD_CPUS=1.
    cpus: process.env.NEXT_BUILD_CPUS ? Number(process.env.NEXT_BUILD_CPUS) : undefined,
    serverActions: {
      // Product and sell-request photo uploads (validated again server-side).
      bodySizeLimit: "12mb",
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
