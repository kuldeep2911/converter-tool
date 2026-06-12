import type {
  ConversionModule,
  ConversionOptions,
  ConversionResult,
} from "@/lib/tools/converters/types";

/**
 * HEIC to JPG conversion module.
 *
 * The real implementation (libheif WASM via the `heic-to` package, lazy-loaded
 * and run in a Web Worker) is added in a later build step. It is intentionally
 * NOT imported here yet so the ~2.7MB decoder stays out of every bundle until a
 * user actually selects a file.
 *
 * This module exists now only so the registry's per-slug dynamic-import map has
 * a real, code-split target. Calling `convert` before the engine is wired up
 * fails loudly rather than returning an empty or fake result.
 */
const heicToJpgConverter: ConversionModule = {
  slug: "heic-to-jpg",
  convert(_file: File, _options: ConversionOptions): Promise<ConversionResult> {
    return Promise.reject(
      new Error(
        "The HEIC to JPG converter is not yet wired up in this build step.",
      ),
    );
  },
};

export default heicToJpgConverter;
