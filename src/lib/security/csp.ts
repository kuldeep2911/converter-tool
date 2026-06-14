/**
 * Content-Security-Policy builder.
 *
 * The CSP is the single most important XSS defense for this site. It is built
 * per-request with a fresh `nonce` (generated in middleware) so that the only
 * inline scripts allowed are the ones Next.js stamps with that nonce — never
 * arbitrary injected `<script>`.
 *
 * Every non-'self' source below is an EXPLICIT allow-list entry with a reason.
 * Nothing wildcard-broad is permitted for scripts. `'unsafe-eval'` (blanket) is
 * NEVER used; only the narrowly-scoped `'wasm-unsafe-eval'` is granted, solely
 * so the libheif WebAssembly module (bundled inside the CSP-safe `heic-to/csp`
 * build, which contains no `eval`/`new Function`) can be instantiated.
 */

/**
 * Google ad/analytics SCRIPT origins (loaded as <script src>). Needed once
 * AdSense + Google Consent Mode / gtag.js are wired up in Step 6. Documented
 * here now so the policy doesn't have to change when ads go live.
 */
const GOOGLE_SCRIPT_SRC = [
  "https://pagead2.googlesyndication.com", // AdSense library (adsbygoogle.js)
  "https://tpc.googlesyndication.com", // AdSense creative/3p frames bootstrap
  "https://partner.googleadservices.com", // AdSense partner ad serving
  "https://adservice.google.com", // AdSense ad service
  "https://www.googletagmanager.com", // gtag.js / Google Consent Mode
];

/** Google origins the ad/analytics scripts open XHR/fetch/beacon connections to. */
const GOOGLE_CONNECT_SRC = [
  "https://pagead2.googlesyndication.com",
  "https://*.googlesyndication.com",
  "https://*.g.doubleclick.net",
  "https://*.google-analytics.com",
  "https://*.analytics.google.com",
  "https://*.googletagmanager.com",
];

/** Google origins that serve ad images / tracking pixels. */
const GOOGLE_IMG_SRC = [
  "https://*.googlesyndication.com",
  "https://*.g.doubleclick.net",
  "https://*.google.com",
  "https://*.gstatic.com",
  "https://*.google-analytics.com",
];

/** Google origins rendered inside ad <iframe>s. */
const GOOGLE_FRAME_SRC = [
  "https://googleads.g.doubleclick.net",
  "https://tpc.googlesyndication.com",
  "https://www.google.com",
];

/**
 * Build the CSP header value for a given per-request nonce.
 *
 * Notes on the converter-critical directives:
 *  - `script-src` includes `'wasm-unsafe-eval'` (NOT `'unsafe-eval'`) for libheif.
 *  - `worker-src 'self' blob:` allows our conversion Web Worker and pdf.js's
 *    worker (which may be instantiated from a blob: URL).
 *  - `img-src` and `connect-src` include `blob:`/`data:` so in-browser result
 *    previews and file reads work without any upload.
 */
export function buildContentSecurityPolicy(nonce: string): string {
  // `next dev` compiles modules with `eval()` for fast-refresh/HMR, which a
  // strict policy would block (the page would render but never hydrate). Allow
  // `'unsafe-eval'` ONLY in development — production stays strict (no eval).
  const isDevelopment = process.env.NODE_ENV === "development";

  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'wasm-unsafe-eval'", // libheif WASM instantiation only — not unsafe-eval
    ...GOOGLE_SCRIPT_SRC,
  ];
  if (isDevelopment) {
    scriptSrc.push("'unsafe-eval'");
  }

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": scriptSrc,
    "style-src": ["'self'", "'unsafe-inline'"], // Tailwind / Next inject styles
    "img-src": ["'self'", "data:", "blob:", ...GOOGLE_IMG_SRC],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", "blob:", "data:", ...GOOGLE_CONNECT_SRC],
    "worker-src": ["'self'", "blob:"], // conversion worker + pdf.js worker
    "frame-src": GOOGLE_FRAME_SRC, // ad iframes only
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"], // mirrors X-Frame-Options: DENY
    "manifest-src": ["'self'"],
  };

  return Object.entries(directives)
    .map(([directive, values]) => `${directive} ${values.join(" ")}`)
    .join("; ");
}
