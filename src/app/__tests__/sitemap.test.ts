import { describe, it, expect } from "vitest";
import sitemap from "@/app/sitemap";
import { getLiveTools } from "@/lib/tools/registry";

describe("sitemap", () => {
  const entries = sitemap();
  const urls = entries.map((entry) => entry.url);

  it("includes the homepage", () => {
    expect(urls.some((url) => url === "https://converterhub.app/")).toBe(true);
  });

  it("includes every live tool's canonical path", () => {
    for (const tool of getLiveTools()) {
      expect(
        urls.some((url) => url.endsWith(tool.seo.canonicalPath)),
        `sitemap missing ${tool.seo.canonicalPath}`,
      ).toBe(true);
    }
  });

  it("excludes admin and api routes", () => {
    expect(urls.every((url) => !url.includes("/admin"))).toBe(true);
    expect(urls.every((url) => !url.includes("/api"))).toBe(true);
  });

  it("includes the policy/info pages", () => {
    for (const path of ["/about", "/contact", "/privacy", "/cookie-policy"]) {
      expect(
        urls.some((url) => url.endsWith(path)),
        `sitemap missing ${path}`,
      ).toBe(true);
    }
  });
});
