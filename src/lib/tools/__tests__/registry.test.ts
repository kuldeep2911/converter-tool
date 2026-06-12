import { describe, it, expect } from "vitest";
import {
  TOOL_REGISTRY,
  getToolBySlug,
  getLiveTools,
  getAllToolSlugs,
  hasConverter,
} from "@/lib/tools/registry";
import type { ToolConfig } from "@/lib/tools/types";

/** Count whitespace-delimited words in a string. */
function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

const liveTools: ToolConfig[] = getLiveTools();

describe("ConverterHub tool registry", () => {
  it("has at least the three launch tools live", () => {
    // Guards against the registry accidentally emptying, which would make the
    // per-tool assertions below vacuously pass.
    expect(liveTools.length).toBeGreaterThanOrEqual(3);
  });

  it("test_every_live_tool_has_complete_seo", () => {
    for (const tool of liveTools) {
      const { seo } = tool;
      expect(seo.title.length, `title too long for ${tool.slug}`).toBeLessThanOrEqual(60);
      expect(seo.title.trim().length, `empty title for ${tool.slug}`).toBeGreaterThan(0);
      expect(
        seo.metaDescription.length,
        `metaDescription too long for ${tool.slug}`,
      ).toBeLessThanOrEqual(155);
      expect(
        seo.metaDescription.trim().length,
        `empty metaDescription for ${tool.slug}`,
      ).toBeGreaterThan(0);
      expect(seo.h1.trim().length, `empty h1 for ${tool.slug}`).toBeGreaterThan(0);
      expect(seo.keywords.length, `no keywords for ${tool.slug}`).toBeGreaterThanOrEqual(1);
      expect(
        seo.canonicalPath.startsWith("/"),
        `canonicalPath must start with "/" for ${tool.slug}`,
      ).toBe(true);
    }
  });

  it("test_every_live_tool_has_200_to_400_word_intro", () => {
    for (const tool of liveTools) {
      const words = wordCount(tool.content.intro);
      expect(words, `intro for ${tool.slug} has ${words} words`).toBeGreaterThanOrEqual(200);
      expect(words, `intro for ${tool.slug} has ${words} words`).toBeLessThanOrEqual(400);
    }
  });

  it("test_getToolBySlug_returns_only_live", () => {
    // Every live tool is retrievable by slug.
    for (const tool of liveTools) {
      expect(getToolBySlug(tool.slug)?.slug).toBe(tool.slug);
    }
    // A non-live tool (if any) and unknown slugs are never returned.
    const nonLive = TOOL_REGISTRY.filter((t) => t.status !== "live");
    for (const tool of nonLive) {
      expect(getToolBySlug(tool.slug)).toBeUndefined();
    }
    expect(getToolBySlug("does-not-exist")).toBeUndefined();
  });

  it("test_slugs_are_unique_and_url_safe", () => {
    const slugs = getAllToolSlugs();
    // Unique.
    expect(new Set(slugs).size).toBe(slugs.length);
    // URL-safe: lowercase letters, digits, single hyphens; no spaces, no
    // leading/trailing/double hyphens.
    const urlSafe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
    for (const slug of slugs) {
      expect(urlSafe.test(slug), `slug "${slug}" is not URL-safe`).toBe(true);
      expect(slug).not.toContain(" ");
    }
  });

  it("test_getConverter_map_has_entry_for_every_live_slug", () => {
    for (const slug of getAllToolSlugs()) {
      expect(hasConverter(slug), `no converter registered for "${slug}"`).toBe(true);
    }
  });
});
