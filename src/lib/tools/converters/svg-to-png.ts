import DOMPurify from "dompurify";
import type {
  ConversionModule,
  ConversionOptions,
  ConversionResult,
} from "@/lib/tools/converters/types";

/**
 * SVG → PNG converter (the reference converter that proves the pipeline).
 *
 * Uses only the native Canvas API — no WASM — so it is lightweight, but it MUST
 * run on the main thread because it needs a DOM `<img>` element and a `<canvas>`
 * 2D context (`runsOnMainThread = true`).
 *
 * Security: SVG can embed `<script>`, event handlers, and external references.
 * The raw text is sanitized with DOMPurify (SVG profile) BEFORE it is ever
 * rendered, so a malicious file cannot execute code in the user's browser.
 */

const SVG_DATA_URL_PREFIX = "data:image/svg+xml;charset=utf-8,";

/**
 * Sanitize raw SVG markup, stripping anything executable. Exported so the
 * sanitization contract can be unit-tested directly.
 */
export function sanitizeSvg(svgText: string): string {
  return DOMPurify.sanitize(svgText, {
    USE_PROFILES: { svg: true, svgFilters: true },
    // Belt-and-braces on top of the SVG profile.
    FORBID_TAGS: ["script", "foreignObject"],
    FORBID_ATTR: ["onload", "onerror", "onclick", "onmouseover"],
  });
}

/** Read an optional positive number from the loosely-typed options bag. */
function positiveNumberOption(
  options: ConversionOptions,
  key: string,
): number | undefined {
  const value = options[key];
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : undefined;
}

/** Resolve the scale multiplier; only 1×, 2×, 4× are supported (default 1×). */
function resolveScale(options: ConversionOptions): number {
  const scale = positiveNumberOption(options, "scale");
  return scale === 2 || scale === 4 ? scale : 1;
}

/** Replace a filename's extension (e.g. "logo.svg" → "logo.png"). */
function withExtension(filename: string, newExtension: string): string {
  const dot = filename.lastIndexOf(".");
  const base = dot === -1 ? filename : filename.slice(0, dot);
  return `${base}${newExtension}`;
}

/** Load sanitized SVG markup into an Image via a same-origin data URL. */
function loadSvgImage(cleanSvg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("The SVG could not be rendered; it may be malformed."));
    // A data URL keeps the load same-origin, so the canvas is never tainted and
    // toBlob() succeeds. No network request is made.
    image.src = SVG_DATA_URL_PREFIX + encodeURIComponent(cleanSvg);
  });
}

/** Export a canvas to a PNG Blob. */
function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Failed to export the canvas to PNG."));
      }
    }, "image/png");
  });
}

const svgToPngConverter: ConversionModule = {
  slug: "svg-to-png",
  runsOnMainThread: true,
  async convert(
    file: File,
    options: ConversionOptions,
  ): Promise<ConversionResult> {
    const rawSvg = await file.text();
    const cleanSvg = sanitizeSvg(rawSvg);
    const image = await loadSvgImage(cleanSvg);

    // Intrinsic size, falling back to the SVG default (300×150) when unknown.
    const intrinsicWidth = image.naturalWidth || image.width || 300;
    const intrinsicHeight = image.naturalHeight || image.height || 150;

    const explicitWidth = positiveNumberOption(options, "width");
    const explicitHeight = positiveNumberOption(options, "height");
    const scale = resolveScale(options);

    let targetWidth: number;
    let targetHeight: number;
    if (explicitWidth || explicitHeight) {
      // Honor explicit dimensions, preserving aspect ratio if only one is given.
      targetWidth =
        explicitWidth ??
        Math.round(((explicitHeight as number) / intrinsicHeight) * intrinsicWidth);
      targetHeight =
        explicitHeight ??
        Math.round(((explicitWidth as number) / intrinsicWidth) * intrinsicHeight);
    } else {
      targetWidth = Math.round(intrinsicWidth * scale);
      targetHeight = Math.round(intrinsicHeight * scale);
    }
    targetWidth = Math.max(1, targetWidth);
    targetHeight = Math.max(1, targetHeight);

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas 2D rendering is not available in this browser.");
    }
    // No background fill → the PNG keeps the SVG's transparency (alpha channel).
    context.clearRect(0, 0, targetWidth, targetHeight);
    context.drawImage(image, 0, 0, targetWidth, targetHeight);

    const blob = await canvasToPngBlob(canvas);
    return {
      blob,
      outputFilename: withExtension(file.name, ".png"),
      outputMimeType: "image/png",
    };
  },
};

export default svgToPngConverter;
