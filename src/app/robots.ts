import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

/**
 * Auto-generated robots.txt.
 *
 * Allows crawling of all public tool/content pages; blocks the admin area and
 * API routes (which are non-indexable and admin-only). References the sitemap so
 * search engines discover every live tool.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
