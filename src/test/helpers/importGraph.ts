import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

/**
 * Static import-graph scanner (shared by the lazy-loading guard and the full
 * regression suite).
 *
 * Walks the STATIC `import`/`export … from` edges reachable from an entry file,
 * deliberately NOT following dynamic `import()` calls. This lets tests prove
 * that heavy libraries (e.g. `heic-to`, `pdfjs-dist`) and the converter modules
 * are only reachable lazily — never bundled into a page's initial chunk.
 */

const SRC = resolve(process.cwd(), "src");

/** Strip block and line comments (keeping `://` in URLs) so they don't match. */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

/**
 * Extract STATIC import/export specifiers. The character classes exclude `(` so
 * dynamic `import(...)` is never matched, and `import.meta` is ignored.
 */
export function staticSpecifiers(source: string): string[] {
  const code = stripComments(source);
  const specifiers: string[] = [];
  const patterns = [
    /\bimport\b(?:[^'"();]|\n)*?\bfrom\s*['"]([^'"]+)['"]/g, // import … from "x"
    /\bexport\b(?:[^'"();]|\n)*?\bfrom\s*['"]([^'"]+)['"]/g, // export … from "x"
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

export interface StaticImportGraph {
  /** Absolute paths of every local source file reachable via static imports. */
  visited: Set<string>;
  /** Bare (node_modules) package specifiers encountered in the graph. */
  bareSpecifiers: Set<string>;
}

/** Build the static import closure starting from `entryFile`. */
export function buildStaticImportGraph(entryFile: string): StaticImportGraph {
  const visited = new Set<string>();
  const bareSpecifiers = new Set<string>();
  const stack = [entryFile];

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
