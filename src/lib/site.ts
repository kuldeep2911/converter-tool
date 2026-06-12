/**
 * Site-wide constants and URL helpers.
 *
 * The production origin comes from `NEXT_PUBLIC_SITE_URL` (set per environment
 * in Vercel). A sensible default keeps local dev and tests deterministic. Every
 * absolute URL the app emits (canonical tags, OpenGraph, JSON-LD, sitemap,
 * robots) is built through `absoluteUrl` so there is a single source of truth.
 */

export const SITE_NAME = "ConverterHub";

export const SITE_TAGLINE =
  "Free file converters that run entirely in your browser — your files never leave your device.";

/** Origin with any trailing slash removed, e.g. "https://converterhub.app". */
export const SITE_URL: string = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://converterhub.app"
).replace(/\/+$/, "");

/** Resolve a root-relative path to an absolute URL against `SITE_URL`. */
export function absoluteUrl(path: string): string {
  return new URL(path, `${SITE_URL}/`).toString();
}
