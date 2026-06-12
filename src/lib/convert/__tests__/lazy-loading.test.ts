import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

/**
 * Bundle-safety guard (architectural test).
 *
 * Walks the STATIC import graph reachable from the dynamic tool page
 * (`src/app/[toolSlug]/page.tsx`), following only static `import`/`export ...
 * from` edges and deliberately NOT following dynamic `import()` calls. It then
 * asserts that:
 *   1. no heavy library (`heic-to`, `pdfjs-dist`) is statically imported, and
 *   2. the converter modules themselves never appear in the static graph —
 *      they are reachable only via the registry's dynamic-import map.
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

/** Strip block and line comments (keeping `://` in URLs) so they don't match. */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

/**
 * Extract STATIC import/export specifiers from source. The character classes
 * exclude `(` so dynamic `import(...)` is never matched, and `import.meta` is
 * ignored (no `from`, and `.` then `)` breaks the run before a quote).
 */
function staticSpecifiers(source: string): string[] {
  const code = stripComments(source);
  const specifiers: string[] = [];
  const patterns = [
    /\bimport\b(?:[^'"();]|\n)*?\bfrom\s*['"]([^'"]+)['"]/g, // import ... from "x"
    /\bexport\b(?:[^'"();]|\n)*?\bfrom\s*['"]([^'"]+)['"]/g, // export ... from "x"
    /\bimport\s*['"]([^'"]+)['"]/g, // side-effect import "x"
  ];
  for (const pattern of patterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(code)) !== null) {
      if (match[1]) {
        specifiers.push(match[1]);
      }
    }
  }
  return specifiers;
}

/** Resolve a local specifier to an existing .ts/.tsx file, else null (bare/non-ts). */
function resolveLocalFile(specifier: string, fromFile: string): string | null {
  let base: string;
  if (specifier.startsWith("@/")) {
    base = join(SRC, specifier.slice(2));
  } else if (specifier.startsWith("./") || specifier.startsWith("../")) {
    base = resolve(dirname(fromFile), specifier);
  } else {
    return null; // bare package specifier
  }
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    join(base, "index.ts"),
    join(base, "index.tsx"),
  ];
  for (const candidate of candidates) {
    if (
      (candidate.endsWith(".ts") || candidate.endsWith(".tsx")) &&
      existsSync(candidate)
    ) {
      return candidate;
    }
  }
  return null;
}

function buildStaticGraph(entry: string): {
  visited: Set<string>;
  bareSpecifiers: Set<string>;
} {
  const visited = new Set<string>();
  const bareSpecifiers = new Set<string>();
  const stack = [entry];

  while (stack.length > 0) {
    const file = stack.pop() as string;
    if (visited.has(file)) {
      continue;
    }
    visited.add(file);

    const source = readFileSync(file, "utf8");
    for (const specifier of staticSpecifiers(source)) {
      const local = resolveLocalFile(specifier, file);
      if (local) {
        if (!visited.has(local)) {
          stack.push(local);
        }
      } else if (!specifier.startsWith(".") && !specifier.startsWith("@/")) {
        bareSpecifiers.add(specifier);
      }
    }
  }

  return { visited, bareSpecifiers };
}

describe("lazy-loading bundle guard", () => {
  const { visited, bareSpecifiers } = buildStaticGraph(ENTRY);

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
