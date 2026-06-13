import { describe, it, expect } from "vitest";
import { join, resolve } from "node:path";
import { buildStaticImportGraph } from "@/test/helpers/importGraph";

/**
 * Bundle-safety guard (architectural test).
 *
 * Uses the shared static import-graph scanner to assert that, starting from the
 * dynamic tool page (`src/app/[toolSlug]/page.tsx`):
 *   1. no heavy library (`heic-to`, `pdfjs-dist`, `dompurify`) is statically
 *      imported, and
 *   2. the converter modules never appear in the static graph — they are
 *      reachable only via the registry's dynamic-import map.
 * If a heavy lib ever leaks into a page chunk, this fails loudly without needing
 * a production build.
 */

const SRC = resolve(process.cwd(), "src");
const ENTRY = join(SRC, "app", "[toolSlug]", "page.tsx");

// The decode/render heavies that MUST stay lazy. (`client-zip` is intentionally
// excluded — it is a tiny static dependency of the engine, not a heavy lib.)
const HEAVY_LIBS = ["heic-to", "pdfjs-dist", "dompurify"];
const CONVERTER_MODULES = [
  "lib/tools/converters/heic-to-jpg",
  "lib/tools/converters/pdf-to-png",
  "lib/tools/converters/svg-to-png",
];

describe("lazy-loading bundle guard", () => {
  const { visited, bareSpecifiers } = buildStaticImportGraph(ENTRY);

  it("the page's static import graph contains no heavy libraries", () => {
    for (const lib of HEAVY_LIBS) {
      const leaked = [...bareSpecifiers].filter(
        (spec) => spec === lib || spec.startsWith(`${lib}/`),
      );
      expect(leaked, `"${lib}" must not be in the page's static graph`).toEqual(
        [],
      );
    }
  });

  it("converter modules are only reachable via dynamic import", () => {
    for (const moduleRelPath of CONVERTER_MODULES) {
      const filePath = join(SRC, `${moduleRelPath}.ts`);
      expect(
        visited.has(filePath),
        `${moduleRelPath} leaked into the page's static graph`,
      ).toBe(false);
    }
  });

  it("actually traversed a meaningful graph (sanity check)", () => {
    // Guard against the scanner silently visiting nothing and passing vacuously.
    expect(visited.size).toBeGreaterThan(5);
    expect(visited.has(ENTRY)).toBe(true);
  });
});
