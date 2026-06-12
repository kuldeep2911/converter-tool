import type { ConversionOptions, ConversionResult } from "@/lib/tools/converters/types";
import type {
  ConvertRequest,
  WorkerOutbound,
} from "@/lib/convert/workerProtocol";

/**
 * Main-thread client for the conversion Web Worker.
 *
 * The worker is created LAZILY on first use (never at import time) and reused
 * for subsequent conversions. The heavy `new URL(..., import.meta.url)` worker
 * chunk is only instantiated when a worker-eligible conversion actually runs.
 */

let workerInstance: Worker | null = null;

function getWorker(): Worker {
  if (workerInstance === null) {
    workerInstance = new Worker(
      new URL("./convert.worker.ts", import.meta.url),
      { type: "module" },
    );
  }
  return workerInstance;
}

export interface WorkerRunCallbacks {
  /** Receives incremental progress (0–1) if the converter reports it. */
  onProgress?: (progress: number) => void;
}

/**
 * Run a converter in the Web Worker and resolve with its result.
 *
 * The file's bytes are transferred (zero-copy) to the worker. Responses are
 * correlated by a generated id so concurrent conversions don't cross wires.
 */
export async function runInWorker(
  slug: string,
  file: File,
  options: ConversionOptions,
  callbacks?: WorkerRunCallbacks,
): Promise<ConversionResult> {
  const worker = getWorker();
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`;
  const fileBuffer = await file.arrayBuffer();

  return new Promise<ConversionResult>((resolve, reject) => {
    const handleMessage = (event: MessageEvent<WorkerOutbound>) => {
      const message = event.data;
      if (!message || message.id !== id) {
        return;
      }
      if (message.type === "progress") {
        callbacks?.onProgress?.(message.progress);
        return;
      }
      worker.removeEventListener("message", handleMessage);
      if (message.type === "done") {
        resolve({
          blob: message.blob,
          outputFilename: message.outputFilename,
          outputMimeType: message.outputMimeType,
        });
      } else {
        reject(new Error(message.message));
      }
    };

    worker.addEventListener("message", handleMessage);

    const request: ConvertRequest = {
      type: "convert",
      id,
      slug,
      fileName: file.name,
      fileType: file.type,
      fileBuffer,
      options,
    };
    worker.postMessage(request, [fileBuffer]);
  });
}
