import type { ToolConfig } from "@/lib/tools/types";
import type { ConversionModule } from "@/lib/tools/converters/types";
import { heicToJpgConfig } from "@/lib/tools/configs/heic-to-jpg";
import { svgToPngConfig } from "@/lib/tools/configs/svg-to-png";
import { pdfToPngConfig } from "@/lib/tools/configs/pdf-to-png";
import { webpToPngConfig } from "@/lib/tools/configs/webp-to-png";

/**
 * The plug-in tool registry.
 *
 * This is the single list the rest of the app reads from. Adding a tool means
 * appending one `ToolConfig` here (plus one converter module wired into
 * `CONVERTER_LOADERS`) — routing, SEO metadata, the sitemap, JSON-LD, and ad
 * slots are all derived from these objects, never hand-written per page.
 */
export const TOOL_REGISTRY: ToolConfig[] = [
  heicToJpgConfig,
  svgToPngConfig,
  pdfToPngConfig,
  webpToPngConfig,
];

/**
 * A registered converter: how to lazily load it, plus a cheap routing flag.
 *
 * `runsOnMainThread` is duplicated here (it also lives on the module) ON PURPOSE:
 * the engine must decide worker-vs-main-thread BEFORE importing the module, or
 * it would pull a heavy library onto the main thread just to read a flag. A test
 * asserts this stays consistent with the module's own flag.
 */
interface ConverterEntry {
  /** `true` when the converter needs DOM APIs (Canvas/Image) → run inline. */
  runsOnMainThread: boolean;
  /** Dynamic import of the converter module; the heavy lib loads only here. */
  load: () => Promise<{ default: ConversionModule }>;
}

/**
 * Lazy converter registry, keyed by slug.
 *
 * Each `load` returns a dynamic `import()` of the converter module — the
 * mechanism that keeps heavy dependencies (libheif WASM, pdf.js) out of the
 * initial bundle. The keys must stay in sync with every live tool's slug, which
 * is enforced by a test.
 *
 * NOTE: the dynamic-import specifiers are intentionally literal, per-slug
 * strings so the bundler can code-split each converter into its own chunk.
 */
const CONVERTER_LOADERS: Record<string, ConverterEntry> = {
  // HEIC uses the CSP-safe `heic-to/csp` build (no eval / no new Function), which
  // encodes via a DOM <canvas> and therefore must run on the main thread. CSP
  // safety is non-negotiable and outranks off-thread execution here.
  "heic-to-jpg": {
    runsOnMainThread: true,
    load: () => import("@/lib/tools/converters/heic-to-jpg"),
  },
  // SVG rendering needs an <img> + <canvas> 2D context (DOM only) → main thread.
  "svg-to-png": {
    runsOnMainThread: true,
    load: () => import("@/lib/tools/converters/svg-to-png"),
  },
  // pdf.js page rendering draws to a <canvas> → main thread (until an
  // OffscreenCanvas worker path is added).
  "pdf-to-png": {
    runsOnMainThread: true,
    load: () => import("@/lib/tools/converters/pdf-to-png"),
  },
};

/** Returns the tool for `slug` only when it is live; otherwise `undefined`. */
export function getToolBySlug(slug: string): ToolConfig | undefined {
  return TOOL_REGISTRY.find((t) => t.slug === slug && t.status === "live");
}

/** Returns every live tool, in registry order. */
export function getLiveTools(): ToolConfig[] {
  return TOOL_REGISTRY.filter((t) => t.status === "live");
}

/** Returns the slugs of all live tools — used by `generateStaticParams`. */
export function getAllToolSlugs(): string[] {
  return getLiveTools().map((t) => t.slug);
}

/**
 * Whether a converter module is registered for `slug`. Exposed primarily so the
 * registry's invariants can be tested without triggering a dynamic import.
 */
export function hasConverter(slug: string): boolean {
  return Object.prototype.hasOwnProperty.call(CONVERTER_LOADERS, slug);
}

/**
 * Whether the converter for `slug` must run on the main thread (DOM-dependent).
 *
 * Cheap synchronous lookup — does NOT import the converter module — so the
 * engine can route worker-vs-inline without loading any heavy library. Throws
 * if the slug has no registered converter.
 */
export function runsOnMainThread(slug: string): boolean {
  const entry = CONVERTER_LOADERS[slug];
  if (!entry) {
    throw new Error(`No converter is registered for tool slug "${slug}".`);
  }
  return entry.runsOnMainThread;
}

/**
 * Lazily load the `ConversionModule` for `slug`.
 *
 * The heavy library inside the module is only fetched/executed when this
 * resolves, i.e. after the user selects a file. Throws a clear error if no
 * converter is registered for the slug.
 */
export async function getConverter(slug: string): Promise<ConversionModule> {
  const entry = CONVERTER_LOADERS[slug];
  if (!entry) {
    throw new Error(
      `No converter is registered for tool slug "${slug}". Add an entry to CONVERTER_LOADERS in src/lib/tools/registry.ts.`,
    );
  }
  const mod = await entry.load();
  return mod.default;
}
