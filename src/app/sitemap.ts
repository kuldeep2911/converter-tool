import type { MetadataRoute } from "next";
import { getLiveTools } from "@/lib/tools/registry";
import { absoluteUrl } from "@/lib/site";

/** Static content/info pages that should be indexed. */
const CONTENT_PATHS = ["/about", "/contact", "/privacy", "/cookie-policy"];

/**
 * Auto-generated sitemap.
 *
 * Built from the tool registry (live tools only) plus the homepage and the
 * static content/policy pages. Adding a live tool adds its URL here
 * automatically — no manual edits.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const home: MetadataRoute.Sitemap[number] = {
    url: absoluteUrl("/"),
    lastModified,
    changeFrequency: "weekly",
    priority: 1,
  };

  const tools: MetadataRoute.Sitemap = getLiveTools().map((tool) => ({
    url: absoluteUrl(tool.seo.canonicalPath),
    lastModified,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const content: MetadataRoute.Sitemap = CONTENT_PATHS.map((path) => ({
    url: absoluteUrl(path),
    lastModified,
    changeFrequency: "monthly",
    priority: 0.3,
  }));

  return [home, ...tools, ...content];
}
