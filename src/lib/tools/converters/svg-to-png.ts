import type {
  ConversionModule,
  ConversionOptions,
  ConversionResult,
} from "@/lib/tools/converters/types";

/**
 * SVG to PNG conversion module.
 *
 * The real implementation (DOMPurify sanitization + native Canvas rendering on
 * the main thread) is added in a later build step. This module exists now only
 * so the registry's per-slug dynamic-import map has a real, code-split target;
 * calling `convert` before the engine is wired up fails loudly.
 */
const svgToPngConverter: ConversionModule = {
  slug: "svg-to-png",
  convert(_file: File, _options: ConversionOptions): Promise<ConversionResult> {
    return Promise.reject(
      new Error(
        "The SVG to PNG converter is not yet wired up in this build step.",
      ),
    );
  },
};

export default svgToPngConverter;
