import type { ConversionOptions } from "@/lib/tools/converters/types";

/**
 * Typed message protocol shared by the main thread (`workerClient`) and the
 * Web Worker (`convert.worker`). Kept dependency-free (types only) so importing
 * it from either side has no runtime side effects.
 */

/** Main thread → worker: please convert this file. */
export interface ConvertRequest {
  type: "convert";
  /** Correlates a response to this request (multiple may be in flight). */
  id: string;
  slug: string;
  fileName: string;
  fileType: string;
  /** The file's bytes, transferred (not copied) to the worker. */
  fileBuffer: ArrayBuffer;
  options: ConversionOptions;
}

/** Worker → main thread: incremental progress (0–1) for `id`. */
export interface ProgressMessage {
  type: "progress";
  id: string;
  progress: number;
}

/** Worker → main thread: conversion succeeded. */
export interface DoneMessage {
  type: "done";
  id: string;
  blob: Blob;
  outputFilename: string;
  outputMimeType: string;
}

/** Worker → main thread: conversion failed. */
export interface ErrorMessage {
  type: "error";
  id: string;
  message: string;
}

export type WorkerInbound = ConvertRequest;
export type WorkerOutbound = ProgressMessage | DoneMessage | ErrorMessage;
