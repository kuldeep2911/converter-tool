import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { generateMetadata } from "@/app/[toolSlug]/page";
import sitemap from "@/app/sitemap";
import {
  getAllToolSlugs,
  getLiveTools,
  hasConverter,
} from "@/lib/tools/registry";
import {
  buildBreadcrumbLd,
  buildFaqLd,
  buildHowToLd,
  buildSoftwareApplicationLd,
} from "@/lib/seo/structuredData";
import { buildStaticImportGraph } from "@/test/helpers/importGraph";

/**
 * Full regression suite — asserts the platform's core invariants across ALL live
 * tools by looping the registry (never hardcoding a tool). If these stay green,
 * SEO, lazy-loading, client-only conversion, and the ad-slot CLS contract all
 * hold no matter how many tools are added.
 */

const SRC = resolve(process.cwd(), "src");
const liveTools = getLiveTools();
const POLICY_PATHS = ["/about", "/contact", "/privacy", "/cookie-policy"];

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** Recursively list application .ts/.tsx files, excluding test/support dirs. */
function listAppSources(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry === "__tests__" || entry === "e2e" || entry === "test") {
      continue; // skip test code + fixtures/helpers
    }
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...listAppSources(full));
    } else if (/\.(ts|tsx)$/.test(entry) && !/\.(test|spec)\.(ts|tsx)$/.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

const appSources = listAppSources(SRC);

describe("every live tool", () => {
  it("has complete SEO metadata", () => {
    for (const tool of liveTools) {
      const { seo } = tool;
      expect(seo.title.length, tool.slug).toBeLessThanOrEqual(60);
      expect(seo.title.trim()).not.toBe("");
      expect(seo.metaDescription.length, tool.slug).toBeLessThanOrEqual(155);
      expect(seo.metaDescription.trim()).not.toBe("");
      expect(seo.h1.trim()).not.toBe("");
      expect(seo.keywords.length).toBeGreaterThanOrEqual(1);
      expect(seo.canonicalPath.startsWith("/")).toBe(true);
    }
  });

  it("has a 200–400 word intro, ≥3 FAQ, and ≥3 how-to steps", () => {
    for (const tool of liveTools) {
      const words = wordCount(tool.content.intro);
      expect(words, `${tool.slug} intro words`).toBeGreaterThanOrEqual(200);
      expect(words, `${tool.slug} intro words`).toBeLessThanOrEqual(400);
      expect(tool.content.faq.length, tool.slug).toBeGreaterThanOrEqual(3);
      expect(tool.content.howToSteps.length, tool.slug).toBeGreaterThanOrEqual(3);
    }
  });

  it("has a registered converter", () => {
    for (const tool of liveTools) {
      expect(hasConverter(tool.slug), tool.slug).toBe(true);
    }
  });

  it("emits valid structured data with a free (price '0') offer", () => {
    for (const tool of liveTools) {
      const sw = buildSoftwareApplicationLd(tool);
      expect(sw["@type"]).toBe("SoftwareApplication");
      expect((sw.offers as Record<string, unknown>).price).toBe("0");

      expect(buildFaqLd(tool)["@type"]).toBe("FAQPage");
      expect(buildHowToLd(tool)["@type"]).toBe("HowTo");
      expect(buildBreadcrumbLd(tool)["@type"]).toBe("BreadcrumbList");
    }
  });
});

describe("metadata", () => {
  it("produces a unique <title> for every tool (no duplicates)", async () => {
    const titles = await Promise.all(
      getAllToolSlugs().map(async (slug) => {
        const meta = await generateMetadata({
          params: Promise.resolve({ toolSlug: slug }),
        });
        return meta.title;
      }),
    );
    expect(new Set(titles).size).toBe(titles.length);
  });
});

describe("sitemap", () => {
  const urls = sitemap().map((entry) => entry.url);

  it("includes every live tool and policy page", () => {
    for (const tool of liveTools) {
      expect(urls.some((u) => u.endsWith(tool.seo.canonicalPath)), tool.slug).toBe(
        true,
      );
    }
    for (const path of POLICY_PATHS) {
      expect(urls.some((u) => u.endsWith(path)), path).toBe(true);
    }
  });

  it("excludes /admin and /api", () => {
    expect(urls.every((u) => !u.includes("/admin"))).toBe(true);
    expect(urls.every((u) => !u.includes("/api"))).toBe(true);
  });
});

describe("bundle safety", () => {
  it("no page statically imports a heavy lib (heic-to / pdfjs-dist)", () => {
    const entries = [
      join(SRC, "app", "page.tsx"),
      join(SRC, "app", "[toolSlug]", "page.tsx"),
    ];
    for (const entry of entries) {
      const { bareSpecifiers } = buildStaticImportGraph(entry);
      for (const lib of ["heic-to", "pdfjs-dist"]) {
        const leaked = [...bareSpecifiers].filter(
          (s) => s === lib || s.startsWith(`${lib}/`),
        );
        expect(leaked, `${lib} leaked into ${entry}`).toEqual([]);
      }
    }
  });
});

describe("privacy: client-only conversion", () => {
  it("test_no_upload_anywhere — no file is ever POSTed to any origin", () => {
    const offenders: string[] = [];
    for (const file of appSources) {
      const source = readFileSync(file, "utf8");
      if (/\bXMLHttpRequest\b/.test(source) || /\bnew\s+FormData\b/.test(source)) {
        offenders.push(file);
      } else if (
        /\bfetch\s*\(/.test(source) &&
        /method\s*:\s*['"]POST['"]/i.test(source)
      ) {
        offenders.push(file);
      }
    }
    expect(offenders, `upload-shaped code found in: ${offenders.join(", ")}`).toEqual(
      [],
    );
  });
});

describe("ads: zero layout shift", () => {
  it("test_all_ad_slots_have_reserved_height", () => {
    const usages: { file: string; tag: string }[] = [];
    for (const file of appSources) {
      const source = readFileSync(file, "utf8");
      for (const tag of source.match(/<AdSlot\b[^>]*?\/?>/g) ?? []) {
        usages.push({ file, tag });
      }
    }
    // Sanity: the pages/widget really do render ad slots.
    expect(usages.length).toBeGreaterThan(0);
    for (const { file, tag } of usages) {
      expect(tag.includes("reservedHeight"), `${file}: ${tag}`).toBe(true);
    }
  });
});
