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
  /** A single ZIP of all results — present only when there is more than one. */
  zipBlob?: Blob;
  zipFilename?: string;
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
 * Convert many files. Validates the batch size, converts each file (continuing
 * past per-file failures), and — when more than one succeeds — zips the results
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

  const results: ConversionResult[] = [];
  const errors: PerFileError[] = [];

  for (const [index, file] of files.entries()) {
    try {
      results.push(...(await convertOne(slug, file, options)));
    } catch (error) {
      errors.push({
        file: file.name,
        code: error instanceof FileValidationError ? error.code : undefined,
        message: error instanceof Error ? error.message : String(error),
      });
    }
    onProgress?.({
      completed: index + 1,
      total: files.length,
      currentFile: file.name,
    });
  }

  if (results.length > 1) {
    return {
      results,
      errors,
      zipBlob: await zipResults(results),
      zipFilename: `${slug}-converted.zip`,
    };
  }

  return { results, errors };
}

/** Zip results into one Blob, de-duplicating any colliding output filenames. */
async function zipResults(results: ConversionResult[]): Promise<Blob> {
  const seen = new Map<string, number>();
  const entries = results.map((result) => {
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

  return downloadZip(entries).blob();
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
