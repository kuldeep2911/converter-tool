import type {
  ConversionModule,
  ConversionOptions,
  ConversionResult,
} from "@/lib/tools/converters/types";

/**
 * PDF → PNG converter (Mozilla pdf.js / `pdfjs-dist`).
 *
 * Each requested page is rendered to a `<canvas>` at the chosen DPI and exported
 * as PNG. A single PDF therefore produces one result PER page; the engine zips
 * them when there is more than one.
 *
 * Threading: rendering uses a DOM `<canvas>` 2D context, so this converter runs
 * on the main thread (`runsOnMainThread = true`). pdf.js still offloads parsing
 * to ITS OWN worker (configured below), so the main thread mainly does canvas
 * raster work.
 *
 * Lazy loading: `pdfjs-dist` is dynamically imported inside `convert`, and its
 * worker is referenced via `new URL(..., import.meta.url)` so the bundler emits
 * it as a separate asset (never inlined). Nothing pdf.js-related is in the
 * initial page bundle — it all loads only after a file is picked.
 */

/** Supported DPI choices; 150 is a good default balance. */
const DEFAULT_DPI = 150;
/** pdf.js viewports are defined at 72 DPI; scale = targetDpi / 72. */
const PDF_BASE_DPI = 72;

let workerConfigured = false;

/** Lazily resolve a positive integer option, or undefined. */
function positiveIntOption(
  options: ConversionOptions,
  key: string,
): number | undefined {
  const value = options[key];
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : undefined;
}

/** Resolve the render DPI from options (72/150/300), defaulting to 150. */
function resolveDpi(options: ConversionOptions): number {
  const dpi = positiveIntOption(options, "dpi");
  return dpi === 72 || dpi === 150 || dpi === 300 ? dpi : DEFAULT_DPI;
}

/**
 * Resolve which 1-based page numbers to render. `options.pages` may be "all"
 * (default) or an array of page numbers; out-of-range/duplicate entries are
 * dropped and the result is sorted ascending.
 */
function resolvePages(options: ConversionOptions, pageCount: number): number[] {
  const all = Array.from({ length: pageCount }, (_, i) => i + 1);
  const requested = options.pages;
  if (!Array.isArray(requested)) {
    return all;
  }
  const valid = requested.filter(
    (n): n is number =>
      typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= pageCount,
  );
  return Array.from(new Set(valid)).sort((a, b) => a - b);
}

/** Filename for a single page, e.g. "report.pdf" → "report_p1.png". */
function pageFilename(originalName: string, pageNumber: number): string {
  const dot = originalName.lastIndexOf(".");
  const base = dot === -1 ? originalName : originalName.slice(0, dot);
  return `${base}_p${pageNumber}.png`;
}

/** Export a canvas to a PNG Blob. */
function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Failed to export the PDF page to PNG."));
      }
    }, "image/png");
  });
}

const pdfToPngConverter: ConversionModule = {
  slug: "pdf-to-png",
  // Canvas rendering needs the DOM → main thread.
  runsOnMainThread: true,
  async convert(
    file: File,
    options: ConversionOptions,
  ): Promise<ConversionResult[]> {
    // Lazy import keeps pdf.js out of the initial bundle.
    const pdfjs = await import("pdfjs-dist");

    if (!workerConfigured) {
      // Reference the worker as a separate asset (do NOT inline it).
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url,
      ).toString();
      workerConfigured = true;
    }

    const data = new Uint8Array(await file.arrayBuffer());
    const loadingTask = pdfjs.getDocument({ data });
    const pdf = await loadingTask.promise;

    try {
      const dpi = resolveDpi(options);
      const scale = dpi / PDF_BASE_DPI;
      const pageNumbers = resolvePages(options, pdf.numPages);
      const results: ConversionResult[] = [];

      for (const pageNumber of pageNumbers) {
        const page = await pdf.getPage(pageNumber);
        try {
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement("canvas");
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);

          const context = canvas.getContext("2d");
          if (!context) {
            throw new Error("Canvas 2D rendering is not available.");
          }

          await page.render({ canvas, canvasContext: context, viewport })
            .promise;

          results.push({
            blob: await canvasToPngBlob(canvas),
            outputFilename: pageFilename(file.name, pageNumber),
            outputMimeType: "image/png",
          });
        } finally {
          page.cleanup();
        }
      }

      return results;
    } finally {
      // Destroying the loading task tears down the document, pages, and worker
      // resources for this conversion.
      await loadingTask.destroy();
    }
  },
};

export default pdfToPngConverter;
