import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/** Public origin of the S3/CDN bucket, when the S3 storage driver is used. */
const s3PublicUrl = process.env.S3_PUBLIC_URL ? new URL(process.env.S3_PUBLIC_URL) : null;

const csp = [
  "default-src 'self'",
  // Next.js inlines its bootstrap scripts; nonces would force every page to be dynamic.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${s3PublicUrl ? ` ${s3PublicUrl.origin}` : ""} https://lh3.googleusercontent.com`,
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "form-action 'self' https://checkout.stripe.com https://accounts.google.com",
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
    remotePatterns: s3PublicUrl
      ? [
          {
            protocol: s3PublicUrl.protocol.replace(":", "") as "http" | "https",
            hostname: s3PublicUrl.hostname,
            pathname: `${s3PublicUrl.pathname.replace(/\/$/, "")}/**`,
          },
        ]
      : [],
  },
  experimental: {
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
