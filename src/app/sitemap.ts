import type { MetadataRoute } from "next";
import { getLiveTools } from "@/lib/tools/registry";
import { absoluteUrl } from "@/lib/site";

/**
 * Auto-generated sitemap.
 *
 * Built from the tool registry (live tools only) plus the homepage. Adding a
 * live tool adds its URL here automatically — no manual edits. Content/marketing
 * pages are appended in later steps.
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

  return [home, ...tools];
}
