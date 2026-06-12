import type {
  ConversionModule,
  ConversionOptions,
  ConversionResult,
} from "@/lib/tools/converters/types";

/**
 * PDF to PNG conversion module.
 *
 * The real implementation (Mozilla pdf.js, lazy-loaded, rendering each page to a
 * canvas) is added in a later build step. It is intentionally NOT imported here
 * yet so pdf.js stays out of every bundle until a user selects a file. This
 * module exists now only so the registry's per-slug dynamic-import map has a
 * real, code-split target; calling `convert` before the engine is wired up
 * fails loudly.
 */
const pdfToPngConverter: ConversionModule = {
  slug: "pdf-to-png",
  convert(_file: File, _options: ConversionOptions): Promise<ConversionResult> {
    return Promise.reject(
      new Error(
        "The PDF to PNG converter is not yet wired up in this build step.",
      ),
    );
  },
};

export default pdfToPngConverter;
