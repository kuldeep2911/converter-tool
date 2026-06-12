import type {
  ConversionModule,
  ConversionOptions,
  ConversionResult,
} from "@/lib/tools/converters/types";

/**
 * HEIC → JPG/PNG converter (libheif WASM via the `heic-to` package).
 *
 * CSP & threading decision (important):
 *   - We import `heic-to/csp`, the build that contains NO `eval` and NO
 *     `new Function`, so the strict Content-Security-Policy never needs the
 *     dangerous `'unsafe-eval'`. (The default `heic-to` build uses `new
 *     Function` and would require it; `heic-to/next` does too.) The only CSP
 *     relaxation needed is the narrowly-scoped `'wasm-unsafe-eval'` for
 *     instantiating the libheif WebAssembly module.
 *   - The trade-off: the `/csp` build encodes the decoded image with
 *     `document.createElement('canvas')`, i.e. it needs the DOM and therefore
 *     MUST run on the main thread (`runsOnMainThread = true`). It cannot run in
 *     a Web Worker (no `OffscreenCanvas` path in this build). We accept a small
 *     INP cost on decode in exchange for CSP safety, which is non-negotiable.
 *
 * The heavy `heic-to/csp` module (~2.7MB incl. WASM) is dynamically imported
 * INSIDE `convert`, so it is never part of the initial page bundle — it loads
 * only after the user picks a file.
 *
 * Multi-image HEIC (e.g. burst/Live Photos) contains several images; libheif
 * exposes the file's PRIMARY image, which is what `heicTo` decodes here.
 */

/** Replace a filename's extension (e.g. "IMG_0001.heic" → "IMG_0001.jpg"). */
function withExtension(filename: string, newExtension: string): string {
  const dot = filename.lastIndexOf(".");
  const base = dot === -1 ? filename : filename.slice(0, dot);
  return `${base}${newExtension}`;
}

/** Map the requested output format to a MIME type + file extension. */
function resolveOutput(options: ConversionOptions): {
  mime: "image/jpeg" | "image/png";
  ext: ".jpg" | ".png";
} {
  return options.outputFormat.toLowerCase() === "png"
    ? { mime: "image/png", ext: ".png" }
    : { mime: "image/jpeg", ext: ".jpg" };
}

/** Clamp the quality option to (0, 1]; default 0.92 for a sharp JPG. */
function resolveQuality(options: ConversionOptions): number {
  const quality = options.quality;
  return typeof quality === "number" && quality > 0 && quality <= 1
    ? quality
    : 0.92;
}

const heicToJpgConverter: ConversionModule = {
  slug: "heic-to-jpg",
  // See the file docstring: the CSP-safe build needs the DOM (canvas) to encode.
  runsOnMainThread: true,
  async convert(
    file: File,
    options: ConversionOptions,
  ): Promise<ConversionResult> {
    // Lazy, CSP-safe import — keeps libheif WASM out of the initial bundle.
    const { heicTo } = await import("heic-to/csp");
    const { mime, ext } = resolveOutput(options);

    const blob =
      mime === "image/png"
        ? await heicTo({ blob: file, type: "image/png" })
        : await heicTo({
            blob: file,
            type: "image/jpeg",
            quality: resolveQuality(options),
          });

    return {
      blob,
      outputFilename: withExtension(file.name, ext),
      outputMimeType: mime,
    };
  },
};

export default heicToJpgConverter;
