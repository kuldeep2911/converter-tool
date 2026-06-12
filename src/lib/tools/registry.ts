import type { ToolConfig } from "@/lib/tools/types";
import type { ConversionModule } from "@/lib/tools/converters/types";
import { heicToJpgConfig } from "@/lib/tools/configs/heic-to-jpg";
import { svgToPngConfig } from "@/lib/tools/configs/svg-to-png";
import { pdfToPngConfig } from "@/lib/tools/configs/pdf-to-png";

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
];

/**
 * Lazy converter loaders, keyed by slug.
 *
 * Each entry is a function returning a dynamic `import()` of the converter
 * module — it is the mechanism that keeps heavy dependencies (libheif WASM,
 * pdf.js) out of the initial bundle. The modules themselves are implemented in
 * later steps; the keys must stay in sync with every live tool's slug, which is
 * enforced by a test.
 *
 * NOTE: the dynamic-import specifiers are intentionally literal, per-slug
 * strings so the bundler can code-split each converter into its own chunk.
 */
const CONVERTER_LOADERS: Record<
  string,
  () => Promise<{ default: ConversionModule }>
> = {
  "heic-to-jpg": () => import("@/lib/tools/converters/heic-to-jpg"),
  "svg-to-png": () => import("@/lib/tools/converters/svg-to-png"),
  "pdf-to-png": () => import("@/lib/tools/converters/pdf-to-png"),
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
 * Lazily load the `ConversionModule` for `slug`.
 *
 * The heavy library inside the module is only fetched/executed when this
 * resolves, i.e. after the user selects a file. Throws a clear error if no
 * converter is registered for the slug.
 */
export async function getConverter(slug: string): Promise<ConversionModule> {
  const loader = CONVERTER_LOADERS[slug];
  if (!loader) {
    throw new Error(
      `No converter is registered for tool slug "${slug}". Add an entry to CONVERTER_LOADERS in src/lib/tools/registry.ts.`,
    );
  }
  const mod = await loader();
  return mod.default;
}
