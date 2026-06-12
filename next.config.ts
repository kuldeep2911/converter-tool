import type { NextConfig } from "next";

/**
 * Static (non-nonce) security headers, applied to every route here so they also
 * cover static assets. The per-request Content-Security-Policy is set in
 * `src/middleware.ts` (it needs a nonce, which must be generated per request).
 */
const securityHeaders = [
  // Force HTTPS for two years, including subdomains; eligible for preload list.
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  // Disable MIME sniffing.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Disallow being framed (clickjacking); CSP frame-ancestors 'none' mirrors it.
  { key: "X-Frame-Options", value: "DENY" },
  // Send only the origin on cross-origin navigations.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Drop powerful features the app never uses; opt out of Topics API.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
