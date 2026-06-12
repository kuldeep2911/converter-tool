import { describe, it, expect } from "vitest";
import { generateMetadata } from "@/app/[toolSlug]/page";
import { getLiveTools } from "@/lib/tools/registry";

describe("tool page generateMetadata", () => {
  it("returns correct title, description and canonical for each live tool", async () => {
    for (const tool of getLiveTools()) {
      const meta = await generateMetadata({
        params: Promise.resolve({ toolSlug: tool.slug }),
      });
      expect(meta.title).toBe(tool.seo.title);
      expect(meta.description).toBe(tool.seo.metaDescription);
      expect(meta.alternates?.canonical).toBe(tool.seo.canonicalPath);
      expect(meta.keywords).toEqual(tool.seo.keywords);
    }
  });

  it("returns empty metadata for an unknown slug", async () => {
    const meta = await generateMetadata({
      params: Promise.resolve({ toolSlug: "this-tool-does-not-exist" }),
    });
    expect(Object.keys(meta)).toHaveLength(0);
  });
});
