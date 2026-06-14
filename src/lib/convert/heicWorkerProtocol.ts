/**
 * Message protocol for the HEIC Web Worker pool. Types only — no runtime code —
 * so it can be imported by both the main thread and the worker safely.
 */

export interface HeicWorkerRequest {
  type: "convert";
  /** The file's index in the batch (used to keep results in order). */
  id: number;
  fileBuffer: ArrayBuffer;
  fileName: string;
  fileType: string;
  /** "jpg" | "png". */
  outputFormat: string;
  /** 0–1 JPEG quality (ignored for PNG). */
  quality: number;
}

export type HeicWorkerResponse =
  | {
      type: "done";
      id: number;
      blob: Blob;
      outputMimeType: string;
      /** Output extension, e.g. ".jpg" / ".png". */
      ext: string;
    }
  | { type: "error"; id: number; message: string };
