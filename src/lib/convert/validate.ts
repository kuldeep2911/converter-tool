import type { ToolInput } from "@/lib/tools/types";

/**
 * Client-side file validation.
 *
 * Conversion is local-only, so there is no server to reject bad input — these
 * checks are the gatekeeper. We validate three independent signals before any
 * heavy library is loaded:
 *   1. file extension (cheap, user-facing),
 *   2. MIME type (when the browser provides a trustworthy one),
 *   3. magic bytes — the file's actual leading bytes — which cannot be faked by
 *      simply renaming a file.
 * Plus a generous size cap that only exists to stop a browser tab from crashing
 * on absurd input (NOT a monetization limit).
 */

export type ValidationErrorCode =
  | "EMPTY"
  | "EXTENSION"
  | "MIME"
  | "FILE_TOO_LARGE"
  | "MAGIC_BYTES"
  | "TOO_MANY_FILES";

/** A typed, user-presentable validation failure. */
export class FileValidationError extends Error {
  readonly code: ValidationErrorCode;
  constructor(code: ValidationErrorCode, message: string) {
    super(message);
    this.name = "FileValidationError";
    this.code = code;
  }
}

/** Number of leading bytes read for magic-byte sniffing. */
const MAGIC_SNIFF_BYTES = 1024;

/** ASCII helper: decode a byte range as latin1-ish text for signature checks. */
function bytesToAscii(bytes: Uint8Array, start: number, end: number): string {
  let out = "";
  for (let i = start; i < end && i < bytes.length; i += 1) {
    out += String.fromCharCode(bytes[i] as number);
  }
  return out;
}

/**
 * Per-format magic-byte matchers, keyed by lowercase extension WITHOUT the dot.
 * A tool may accept several extensions; the file passes if ANY matcher for its
 * accepted extensions matches.
 */
const MAGIC_MATCHERS: Record<string, (bytes: Uint8Array) => boolean> = {
  // ISO-BMFF: bytes 4..8 spell "ftyp" (HEIC/HEIF are ftyp-boxed).
  heic: (b) => bytesToAscii(b, 4, 8) === "ftyp",
  heif: (b) => bytesToAscii(b, 4, 8) === "ftyp",
  // "%PDF" at offset 0.
  pdf: (b) => bytesToAscii(b, 0, 4) === "%PDF",
  // SVG is XML/text: must look like markup that contains an <svg> root.
  svg: (b) => {
    const head = bytesToAscii(b, 0, b.length).replace(/^﻿/, "").trimStart();
    const lower = head.toLowerCase();
    const looksLikeMarkup =
      lower.startsWith("<svg") ||
      lower.startsWith("<?xml") ||
      lower.startsWith("<!--") ||
      lower.startsWith("<!doctype");
    return looksLikeMarkup && lower.includes("<svg");
  },
  // Common output formats included for completeness / future input tools.
  png: (b) =>
    b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  jpg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  jpeg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
};

/** Lowercase extension of a filename, including the leading dot (or ""). */
function extensionOf(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot === -1 ? "" : filename.slice(dot).toLowerCase();
}

/** Read the first `MAGIC_SNIFF_BYTES` of a file as bytes. */
async function readMagicBytes(file: File): Promise<Uint8Array> {
  const slice = file.slice(0, MAGIC_SNIFF_BYTES);
  const buffer = await slice.arrayBuffer();
  return new Uint8Array(buffer);
}

/**
 * Validate a single file against a tool's input config. Resolves on success;
 * rejects with a `FileValidationError` carrying a typed `code` on failure.
 */
export async function validateFile(
  file: File,
  input: ToolInput,
): Promise<void> {
  if (file.size === 0) {
    throw new FileValidationError("EMPTY", `"${file.name}" is empty.`);
  }

  // 1. Extension.
  const ext = extensionOf(file.name);
  const acceptedExts = input.acceptedExtensions.map((e) => e.toLowerCase());
  if (!acceptedExts.includes(ext)) {
    throw new FileValidationError(
      "EXTENSION",
      `"${file.name}" has an unsupported extension. Expected one of: ${acceptedExts.join(", ")}.`,
    );
  }

  // 2. MIME — only enforced when the browser provides a specific, non-generic
  //    type. Empty or octet-stream types are common for HEIC/SVG and are not
  //    treated as failures (extension + magic bytes still guard the file).
  const mime = file.type.trim().toLowerCase();
  if (
    mime !== "" &&
    mime !== "application/octet-stream" &&
    input.acceptedMimeTypes.length > 0 &&
    !input.acceptedMimeTypes.map((m) => m.toLowerCase()).includes(mime)
  ) {
    throw new FileValidationError(
      "MIME",
      `"${file.name}" has an unexpected content type "${file.type}".`,
    );
  }

  // 3. Size cap (safety only).
  const maxBytes = input.maxFileSizeMB * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new FileValidationError(
      "FILE_TOO_LARGE",
      `"${file.name}" is larger than the ${input.maxFileSizeMB} MB limit.`,
    );
  }

  // 4. Magic bytes — the file's real content must match one of its accepted
  //    extensions' signatures. Extensions with no known signature are skipped.
  const bytes = await readMagicBytes(file);
  const relevantMatchers = acceptedExts
    .map((e) => MAGIC_MATCHERS[e.replace(/^\./, "")])
    .filter((fn): fn is (b: Uint8Array) => boolean => Boolean(fn));

  if (relevantMatchers.length > 0 && !relevantMatchers.some((fn) => fn(bytes))) {
    throw new FileValidationError(
      "MAGIC_BYTES",
      `"${file.name}" does not appear to be a valid ${acceptedExts.join("/")} file.`,
    );
  }
}

/**
 * Validate a batch's size before per-file validation. Enforces the generous
 * `maxBatchFiles` safety cap. Per-file checks are done with `validateFile`.
 */
export function validateBatch(files: File[], input: ToolInput): void {
  if (files.length === 0) {
    throw new FileValidationError("EMPTY", "No files were selected.");
  }
  if (files.length > input.maxBatchFiles) {
    throw new FileValidationError(
      "TOO_MANY_FILES",
      `You selected ${files.length} files, but the maximum is ${input.maxBatchFiles}.`,
    );
  }
}
