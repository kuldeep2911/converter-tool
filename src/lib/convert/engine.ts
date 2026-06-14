import { downloadZip } from "client-zip";
import type {
  ConversionOptions,
  ConversionResult,
} from "@/lib/tools/converters/types";
import {
  getConverter,
  getToolBySlug,
  runsOnMainThread,
} from "@/lib/tools/registry";
import {
  FileValidationError,
  type ValidationErrorCode,
  validateBatch,
  validateFile,
} from "@/lib/convert/validate";
import { runInWorker } from "@/lib/convert/workerClient";
import {
  HEIC_WORKER_POOL_SLUG,
  convertHeicBatch,
  supportsHeicWorkerPool,
} from "@/lib/convert/heicWorkerPool";

/**
 * The conversion orchestrator — generic glue every tool reuses.
 *
 * Responsibilities:
 *   - validate input against the tool's config,
 *   - route each conversion to a Web Worker or inline (main thread) based on the
 *     registry's cheap `runsOnMainThread` flag (no heavy import to decide),
 *   - collect results, zip multi-file batches, and trigger downloads.
 * It holds no per-tool knowledge; everything comes from the registry/config.
 */

/** Per-file progress reported by `convertMany`. */
export interface ConvertProgress {
  completed: number;
  total: number;
  currentFile: string;
}

/** A single file that failed (validation or conversion), kept for display. */
export interface PerFileError {
  file: string;
  code?: ValidationErrorCode;
  message: string;
}

/** Aggregate outcome of converting a batch. */
export interface ConvertManyResult {
  /** Successful per-file results, in input order. */
  results: ConversionResult[];
  /** Per-file failures; the batch continues past individual errors. */
  errors: PerFileError[];
}

/**
 * Convert a single file: validate → load converter (lazily) → run.
 *
 * Returns an array because one input may yield several outputs (e.g. a PDF's
 * pages). DOM-dependent converters run inline; worker-eligible ones run
 * off-thread. Crucially, the worker path never imports the converter on the
 * main thread.
 */
export async function convertOne(
  slug: string,
  file: File,
  options: ConversionOptions,
): Promise<ConversionResult[]> {
  const tool = getToolBySlug(slug);
  if (!tool) {
    throw new Error(`Unknown or unavailable tool "${slug}".`);
  }

  await validateFile(file, tool.input);

  if (runsOnMainThread(slug)) {
    const converter = await getConverter(slug);
    const output = await converter.convert(file, options);
    return Array.isArray(output) ? output : [output];
  }
  // Worker converters currently produce a single result.
  return [await runInWorker(slug, file, options)];
}

/**
 * Maximum conversions in flight at once (a sliding window).
 *
 * Deliberately bounded: each in-flight conversion can hold a full-resolution
 * decoded bitmap, so an unbounded/huge value would risk out-of-memory crashes on
 * large batches of large photos. JavaScript is single-threaded, so CPU-bound
 * decoding (e.g. libheif) cannot truly run in parallel regardless — this
 * concurrency overlaps the async file-read/encode steps for a real throughput
 * win while keeping peak memory safe even at the 250-file cap.
 */
const CONVERSION_CONCURRENCY = 8;

/**
 * Run `worker(index)` for every index in [0, count) with at most `limit` in
 * flight at any moment (sliding-window concurrency).
 */
async function runWithConcurrency(
  count: number,
  limit: number,
  worker: (index: number) => Promise<void>,
): Promise<void> {
  let nextIndex = 0;
  const runLane = async (): Promise<void> => {
    while (nextIndex < count) {
      const index = nextIndex;
      nextIndex += 1;
      await worker(index);
    }
  };
  const lanes = Array.from({ length: Math.min(limit, count) }, () => runLane());
  await Promise.all(lanes);
}

/**
 * Convert many files with bounded parallelism. Validates the batch size,
 * converts files concurrently (continuing past per-file failures), preserves
 * input order in the results, and — when more than one output exists — zips them
 * into a single Blob via `client-zip`.
 */
export async function convertMany(
  slug: string,
  files: File[],
  options: ConversionOptions,
  onProgress?: (progress: ConvertProgress) => void,
): Promise<ConvertManyResult> {
  const tool = getToolBySlug(slug);
  if (!tool) {
    throw new Error(`Unknown or unavailable tool "${slug}".`);
  }

  validateBatch(files, tool.input);

  // HEIC decoding is CPU-heavy (libheif WASM). Where the browser supports it,
  // run a pool of Web Workers for GENUINE multi-core parallelism (each worker
  // decodes off-thread via OffscreenCanvas). The main-thread path below is the
  // fallback for older browsers.
  if (slug === HEIC_WORKER_POOL_SLUG && supportsHeicWorkerPool()) {
    return convertHeicBatch(files, options, onProgress);
  }

  const total = files.length;
  // Indexed slots keep results in input order regardless of completion order.
  const perFile: ConversionResult[][] = new Array(total);
  const errors: PerFileError[] = [];
  let completed = 0;

  const processIndex = async (index: number): Promise<void> => {
    const file = files[index] as File;
    try {
      perFile[index] = await convertOne(slug, file, options);
    } catch (error) {
      perFile[index] = [];
      errors.push({
        file: file.name,
        code: error instanceof FileValidationError ? error.code : undefined,
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      completed += 1;
      onProgress?.({ completed, total, currentFile: file.name });
    }
  };

  await runWithConcurrency(total, CONVERSION_CONCURRENCY, processIndex);

  // Zipping is deferred to download time (see `downloadResultsAsZip`) so the ZIP
  // is never held in memory unless/until the user asks for it — and on supporting
  // browsers it is streamed straight to disk, never materialized at all.
  return { results: perFile.flat(), errors };
}

/** A single entry to place in a ZIP. */
interface ZipEntry {
  name: string;
  input: Blob;
}

/** Build ZIP entries from results, de-duplicating any colliding output names. */
function buildZipEntries(results: ConversionResult[]): ZipEntry[] {
  const seen = new Map<string, number>();
  return results.map((result) => {
    const original = result.outputFilename;
    const count = seen.get(original) ?? 0;
    seen.set(original, count + 1);

    let name = original;
    if (count > 0) {
      const dot = original.lastIndexOf(".");
      name =
        dot === -1
          ? `${original}-${count}`
          : `${original.slice(0, dot)}-${count}${original.slice(dot)}`;
    }
    return { name, input: result.blob };
  });
}

/**
 * Assemble results into a single ZIP Blob. Used as the fallback path and as a
 * pure, testable unit (the streaming path below cannot be unit-tested).
 */
export async function buildZipBlob(results: ConversionResult[]): Promise<Blob> {
  return downloadZip(buildZipEntries(results)).blob();
}

/** Minimal typing for the File System Access save-picker (not in lib.dom yet). */
interface SaveFilePickerWindow {
  showSaveFilePicker(options?: {
    suggestedName?: string;
    types?: { description?: string; accept: Record<string, string[]> }[];
  }): Promise<FileSystemFileHandle>;
}

function supportsFileSystemAccess(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof (window as unknown as SaveFilePickerWindow).showSaveFilePicker ===
      "function"
  );
}

/**
 * Download all results as one ZIP.
 *
 * On Chromium-based browsers the ZIP is STREAMED directly to the file the user
 * picks (File System Access API) — it is never fully held in memory, so even
 * hundreds of large images cannot exhaust the tab. Every other browser falls
 * back to building the ZIP blob in memory and downloading it.
 *
 * Returns `false` if the user cancelled the save dialog, `true` otherwise.
 */
export async function downloadResultsAsZip(
  results: ConversionResult[],
  filename: string,
): Promise<boolean> {
  const entries = buildZipEntries(results);

  if (supportsFileSystemAccess()) {
    try {
      const handle = await (
        window as unknown as SaveFilePickerWindow
      ).showSaveFilePicker({
        suggestedName: filename,
        types: [
          { description: "ZIP archive", accept: { "application/zip": [".zip"] } },
        ],
      });

      const writable = await handle.createWritable();
      const response = downloadZip(entries);
      if (response.body) {
        await response.body.pipeTo(writable);
      } else {
        await writable.write(await response.blob());
        await writable.close();
      }
      return true;
    } catch (error) {
      // The user dismissed the picker → not an error, and nothing to download.
      if (error instanceof DOMException && error.name === "AbortError") {
        return false;
      }
      // ANY other failure — an unsupported context, a denied/locked write
      // target, or a streaming error mid-write — must not lose the user's
      // archive. Fall back to building the ZIP in memory and downloading it the
      // ordinary way, so "Download all" always produces a file.
      if (typeof console !== "undefined") {
        console.error("Streaming ZIP save failed; using in-memory fallback.", error);
      }
      return fallbackZipDownload(entries, filename);
    }
  }

  return fallbackZipDownload(entries, filename);
}

async function fallbackZipDownload(
  entries: ZipEntry[],
  filename: string,
): Promise<boolean> {
  triggerDownload(await downloadZip(entries).blob(), filename);
  return true;
}

/**
 * Trigger a browser download of a blob. Browser-only (uses `document`); never
 * called during conversion logic, so it stays out of the testable core.
 */
export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Revoke on the next tick so the download has begun.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
