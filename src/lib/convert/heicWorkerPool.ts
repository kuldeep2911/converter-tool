import type { ConversionResult } from "@/lib/tools/converters/types";
import type { ConvertProgress, PerFileError } from "@/lib/convert/engine";
import type {
  HeicWorkerRequest,
  HeicWorkerResponse,
} from "@/lib/convert/heicWorkerProtocol";

/** The slug whose batches are routed through the HEIC worker pool. */
export const HEIC_WORKER_POOL_SLUG = "heic-to-jpg";

/**
 * Hard ceiling on simultaneous workers. Each worker holds its OWN libheif WASM
 * heap plus, while decoding, a full-resolution RGBA `ImageBitmap` and an
 * `OffscreenCanvas` of the same image — easily 100–200MB peak for a 12MP photo.
 * The scheduler ramps UP toward this only as conversions actually succeed, so
 * this is a cap, not a starting point.
 */
const MAX_WORKERS = 4;

/** The subset of the `Worker` API the pool uses (lets tests inject a fake). */
export interface PoolWorker {
  postMessage(message: HeicWorkerRequest, transfer: Transferable[]): void;
  addEventListener(
    type: "message",
    listener: (event: MessageEvent<HeicWorkerResponse>) => void,
  ): void;
  addEventListener(
    type: "error" | "messageerror",
    listener: (event: Event) => void,
  ): void;
  removeEventListener(
    type: "message",
    listener: (event: MessageEvent<HeicWorkerResponse>) => void,
  ): void;
  removeEventListener(
    type: "error" | "messageerror",
    listener: (event: Event) => void,
  ): void;
  terminate(): void;
}

export type WorkerFactory = () => PoolWorker;

/** Whether the browser can run the worker pool (Workers + OffscreenCanvas). */
export function supportsHeicWorkerPool(): boolean {
  return (
    typeof Worker !== "undefined" &&
    typeof OffscreenCanvas !== "undefined" &&
    typeof createImageBitmap !== "undefined"
  );
}

/** Default factory: a real module worker (heavy chunk built via `new URL`). */
function defaultWorkerFactory(): PoolWorker {
  return new Worker(new URL("./heic.worker.ts", import.meta.url), {
    type: "module",
  }) as unknown as PoolWorker;
}

/**
 * The MOST workers we'd ever run in parallel, given the hardware. This is only a
 * ceiling — the scheduler starts at 1 and ramps toward it.
 *
 * The guiding rule is "never crash the tab". A single decode is memory-heavy, so
 * parallelism is a privilege reserved for devices that clearly have headroom:
 *  - Mobile devices ALWAYS run strictly one file at a time (a phone tab's memory
 *    budget can't safely hold two full-resolution frames).
 *  - So does any machine reporting ≤4GB of RAM.
 *  - Only roomy desktops ramp above one, and even then conservatively.
 *
 * `deviceMemory` reflects total INSTALLED RAM (Chrome-only) and says nothing
 * about what's free right now, so it's used only to *withhold* parallelism, never
 * to justify a high one; the runtime ramp/back-off is the real control.
 */
export function maxConcurrency(fileCount: number): number {
  const nav:
    | (Navigator & {
        deviceMemory?: number;
        userAgentData?: { mobile?: boolean };
      })
    | undefined = typeof navigator !== "undefined" ? navigator : undefined;

  const isMobile =
    nav?.userAgentData?.mobile === true ||
    (typeof nav?.userAgent === "string" &&
      /Mobi|Android|iPhone|iPad|iPod/i.test(nav.userAgent));
  if (isMobile) return 1;

  const memoryGb = nav?.deviceMemory;
  if (typeof memoryGb === "number" && memoryGb <= 4) return 1;

  const cores = nav?.hardwareConcurrency || 4;
  // Unknown RAM (e.g. Firefox/Safari) → at most 2; known-roomy → 1 per ~2GB.
  const memoryCap =
    typeof memoryGb === "number" ? Math.max(1, Math.floor(memoryGb / 2)) : 2;
  return Math.max(1, Math.min(MAX_WORKERS, cores, memoryCap, fileCount));
}

/** Replace a filename's extension (e.g. "IMG_0001.heic" → "IMG_0001.jpg"). */
function withExtension(filename: string, newExtension: string): string {
  const dot = filename.lastIndexOf(".");
  const base = dot === -1 ? filename : filename.slice(0, dot);
  return `${base}${newExtension}`;
}

/** Outcome of decoding one file on one worker. */
interface TaskOutcome {
  ok: boolean;
  /** The worker thread itself died (almost always memory exhaustion). */
  crashed?: boolean;
  error?: string;
}

/**
 * Run a single file on a single worker. Resolves (never rejects) with the
 * outcome. A `"done"`/`"error"` message is a normal per-file result; an `error`/
 * `messageerror` worker event means the thread crashed — treated separately
 * because that's the memory-pressure signal we adapt to.
 */
function runTask(
  worker: PoolWorker,
  index: number,
  files: File[],
  payload: { outputFormat: string; quality: number },
  ordered: (ConversionResult | undefined)[],
): Promise<TaskOutcome> {
  return new Promise<TaskOutcome>((resolve) => {
    let settled = false;
    const file = files[index] as File;

    const cleanup = (): void => {
      worker.removeEventListener("message", onMessage);
      worker.removeEventListener("error", onCrash);
      worker.removeEventListener("messageerror", onCrash);
    };

    const onMessage = (event: MessageEvent<HeicWorkerResponse>): void => {
      const message = event.data;
      if (!message || message.id !== index || settled) return;
      settled = true;
      cleanup();
      if (message.type === "done") {
        ordered[index] = {
          blob: message.blob,
          outputFilename: withExtension(file.name, message.ext),
          outputMimeType: message.outputMimeType,
        };
        resolve({ ok: true });
      } else {
        resolve({ ok: false, error: message.message });
      }
    };

    const onCrash = (): void => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        ok: false,
        crashed: true,
        error: "The conversion worker ran out of memory.",
      });
    };

    worker.addEventListener("message", onMessage);
    worker.addEventListener("error", onCrash);
    worker.addEventListener("messageerror", onCrash);

    file
      .arrayBuffer()
      .then((buffer) => {
        if (settled) return;
        worker.postMessage(
          {
            type: "convert",
            id: index,
            fileBuffer: buffer,
            fileName: file.name,
            fileType: file.type,
            outputFormat: payload.outputFormat,
            quality: payload.quality,
          },
          [buffer],
        );
      })
      .catch(() => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve({ ok: false, error: "Could not read the file." });
      });
  });
}

/** Reports a file reaching its FINAL state (success or unrecoverable error). */
type ReportFinal = (
  index: number,
  error: string | null,
  fileName: string,
) => void;

/**
 * Adaptive scheduler. Starts at one in-flight decode and only raises the limit
 * after a run of successes (so concurrency tracks the RAM actually available,
 * not the RAM installed). The first time a worker crashes — the memory-pressure
 * signal — it drops permanently to one-by-one, frees the spare workers, and
 * re-queues the crashed file to be retried alone with the full memory budget.
 */
function runAdaptive(
  files: File[],
  payload: { outputFormat: string; quality: number },
  ceiling: number,
  ordered: (ConversionResult | undefined)[],
  reportFinal: ReportFinal,
  workerFactory: WorkerFactory,
): Promise<void> {
  const total = files.length;
  const queue: number[] = Array.from({ length: total }, (_, i) => i);
  const retried = new Set<number>();
  const idle: PoolWorker[] = [];
  const all = new Set<PoolWorker>();

  let queuePointer = 0;
  let permits = 1; // current in-flight limit; ramps 1 → ceiling
  let inFlight = 0;
  let successStreak = 0;
  let degraded = false; // a worker crashed → stay sequential for the rest
  let remaining = total; // files not yet in a final state

  return new Promise<void>((resolveAll) => {
    const retireSpareWorkers = (keep: number): void => {
      while (idle.length > keep) {
        const worker = idle.pop() as PoolWorker;
        all.delete(worker);
        worker.terminate();
      }
    };

    const spawn = (): PoolWorker => {
      const worker = workerFactory();
      all.add(worker);
      return worker;
    };

    const pump = (): void => {
      if (remaining === 0) {
        for (const worker of all) worker.terminate();
        all.clear();
        resolveAll();
        return;
      }
      if (degraded) retireSpareWorkers(1);
      while (inFlight < permits && queuePointer < queue.length) {
        const index = queue[queuePointer] as number;
        queuePointer += 1;
        inFlight += 1;
        const worker = idle.pop() ?? spawn();
        void runTask(worker, index, files, payload, ordered).then((outcome) =>
          onTaskDone(index, worker, outcome),
        );
      }
    };

    const onTaskDone = (
      index: number,
      worker: PoolWorker,
      outcome: TaskOutcome,
    ): void => {
      inFlight -= 1;
      const name = (files[index] as File).name;

      if (outcome.ok) {
        idle.push(worker);
        successStreak += 1;
        // Ramp up only after sustained success, and never once degraded.
        if (
          !degraded &&
          permits < ceiling &&
          successStreak >= Math.max(2, permits)
        ) {
          permits += 1;
          successStreak = 0;
        }
        reportFinal(index, null, name);
        remaining -= 1;
      } else if (outcome.crashed) {
        // The worker thread is gone — discard it and back off hard.
        all.delete(worker);
        worker.terminate();
        degraded = true;
        permits = 1;
        successStreak = 0;
        retireSpareWorkers(0);
        if (retried.has(index)) {
          reportFinal(index, outcome.error ?? "Conversion failed.", name);
          remaining -= 1;
        } else {
          // Retry once, now that we're sequential and memory has been freed.
          retried.add(index);
          queue.push(index);
        }
      } else {
        // A genuine per-file decode error (e.g. corrupt file) — keep the worker,
        // record it, and don't waste a retry.
        idle.push(worker);
        successStreak = 0;
        reportFinal(index, outcome.error ?? "Conversion failed.", name);
        remaining -= 1;
      }

      pump();
    };

    pump();
  });
}

/**
 * Convert a batch of HEIC files using Web Workers for multi-core parallelism,
 * while staying within whatever memory is actually free.
 *
 * Rather than guessing a safe parallelism from installed RAM (which it isn't —
 * see {@link maxConcurrency}), this starts strictly one-at-a-time and lets the
 * adaptive scheduler raise concurrency only as conversions succeed, collapsing
 * back to one-by-one the instant a worker is killed by memory pressure. Results
 * stay in input order; per-file failures are collected without aborting.
 */
export async function convertHeicBatch(
  files: File[],
  options: { outputFormat: string; quality?: number },
  onProgress?: (progress: ConvertProgress) => void,
  workerFactory: WorkerFactory = defaultWorkerFactory,
): Promise<{ results: ConversionResult[]; errors: PerFileError[] }> {
  const total = files.length;
  const ordered: (ConversionResult | undefined)[] = new Array(total);
  const errorByIndex = new Map<number, string>();
  const payload = {
    outputFormat: options.outputFormat,
    quality: typeof options.quality === "number" ? options.quality : 0.92,
  };

  let completed = 0;
  const reportFinal: ReportFinal = (index, error, fileName) => {
    if (error === null) {
      errorByIndex.delete(index);
    } else {
      errorByIndex.set(index, error);
    }
    completed += 1;
    onProgress?.({ completed, total, currentFile: fileName });
  };

  await runAdaptive(
    files,
    payload,
    maxConcurrency(total),
    ordered,
    reportFinal,
    workerFactory,
  );

  // Reconcile: any index left with neither a result nor a recorded error is
  // reported as failed, never silently dropped.
  for (let i = 0; i < total; i += 1) {
    if (ordered[i] === undefined && !errorByIndex.has(i)) {
      errorByIndex.set(i, "The conversion stopped unexpectedly.");
    }
  }

  const results = ordered.filter(
    (result): result is ConversionResult => result !== undefined,
  );
  const errors: PerFileError[] = [...errorByIndex.entries()]
    .sort(([a], [b]) => a - b)
    .map(([index, message]) => ({ file: (files[index] as File).name, message }));

  return { results, errors };
}
