import { NextResponse, type NextRequest } from "next/server";
import { buildContentSecurityPolicy } from "@/lib/security/csp";

/**
 * Edge middleware that attaches a strict, per-request CSP with a fresh nonce.
 *
 * The nonce is forwarded on the REQUEST headers (`x-nonce` and the
 * `Content-Security-Policy` header) so Next.js stamps it onto the inline scripts
 * it renders, and is also set on the RESPONSE so the browser enforces it. This
 * is the official Next.js nonce pattern; it opts matched routes into dynamic
 * rendering (required for a per-request nonce). The HTML content is unchanged
 * and remains fully crawlable.
 *
 * Static, non-nonce security headers (HSTS, X-Frame-Options, etc.) are set in
 * `next.config.ts` so they also cover static assets.
 */
export function middleware(request: NextRequest): NextResponse {
  // A base64 nonce, unique per request.
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildContentSecurityPolicy(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    /*
     * Run on all page routes, but skip Next internals and static assets:
     * - _next/static, _next/image, favicon
     * - prefetch requests (so prefetches don't churn nonces)
     */
    {
      source: "/((?!_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
