/**
 * Conversion module contract.
 *
 * A converter module is loaded LAZILY by slug (dynamic import) from the registry
 * — it is NEVER statically imported into the registry. This is what keeps heavy
 * dependencies (e.g. the ~2.7MB libheif WASM decoder, pdf.js) out of the initial
 * page bundle: the code that pulls them in only executes after a user picks a
 * file. See `getConverter` in `../registry.ts`.
 */

/**
 * Options passed to a `convert` call.
 *
 * `outputFormat` is always present; tool-specific options (e.g. `quality`,
 * `dpi`, `pages`) are carried via the index signature so each converter can read
 * the extras it understands without widening this shared type.
 */
export interface ConversionOptions {
  /** The desired output format, e.g. "jpg" | "png". */
  outputFormat: string;
  /** Optional output quality (0-1) for lossy formats such as JPG. */
  quality?: number;
  /** Tool-specific options (e.g. dpi, page selection). */
  [key: string]: unknown;
}

/** The result of a single conversion: an in-memory blob ready for download. */
export interface ConversionResult {
  /** The converted file's bytes. Never uploaded — stays in the browser. */
  blob: Blob;
  /** Suggested download filename, e.g. "photo.jpg". */
  outputFilename: string;
  /** MIME type of `blob`, e.g. "image/jpeg". */
  outputMimeType: string;
}

/**
 * A self-contained conversion implementation for one tool.
 *
 * `convert` runs entirely client-side. Where the underlying library supports it,
 * the engine runs this inside a Web Worker (off the main thread, to protect
 * INP); converters that require the DOM (e.g. Canvas) can opt out via an
 * additional `runsOnMainThread` flag handled by the engine in a later step.
 */
export interface ConversionModule {
  /** Must equal the owning `ToolConfig.slug`. */
  slug: string;
  /**
   * When `true`, this converter MUST run on the main thread because it needs
   * browser DOM APIs unavailable in a Web Worker (e.g. an `<img>` element or a
   * `<canvas>` 2D context). The engine reads the equivalent flag from the
   * registry to route work WITHOUT importing this module, so the decision never
   * forces a heavy library onto the main thread. Defaults to `false`
   * (worker-eligible) when omitted.
   */
  runsOnMainThread?: boolean;
  /** Convert a single file to the requested output format. */
  convert(file: File, options: ConversionOptions): Promise<ConversionResult>;
}
