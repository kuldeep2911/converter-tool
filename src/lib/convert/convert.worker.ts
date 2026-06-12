import { getConverter } from "@/lib/tools/registry";
import type {
  WorkerInbound,
  WorkerOutbound,
} from "@/lib/convert/workerProtocol";

/**
 * The conversion Web Worker.
 *
 * Runs off the main thread to protect INP. It dynamically imports (via
 * `getConverter`) only the converter module for the requested slug, so a heavy
 * library (e.g. libheif WASM) is fetched inside the worker and never touches the
 * main thread or the initial page bundle.
 *
 * DOM-dependent converters (Canvas/Image) are NOT routed here — the engine runs
 * those inline on the main thread; this worker only ever receives worker-
 * eligible slugs.
 */

// `self` is typed as `Window` under the "dom" lib; narrow it to the minimal
// worker surface we use without pulling in the conflicting "webworker" lib.
interface WorkerScope {
  postMessage(message: WorkerOutbound): void;
  addEventListener(
    type: "message",
    listener: (event: MessageEvent<WorkerInbound>) => void,
  ): void;
}

const ctx = self as unknown as WorkerScope;

ctx.addEventListener("message", (event) => {
  const message = event.data;
  if (!message || message.type !== "convert") {
    return;
  }
  void handleConvert(message);
});

async function handleConvert(message: WorkerInbound): Promise<void> {
  try {
    const converter = await getConverter(message.slug);
    const file = new File([message.fileBuffer], message.fileName, {
      type: message.fileType,
    });
    const output = await converter.convert(file, message.options);
    // The worker message protocol carries a single result; worker-eligible
    // converters produce exactly one output (multi-output converters run inline).
    const results = Array.isArray(output) ? output : [output];
    const result = results[0];
    if (results.length !== 1 || !result) {
      throw new Error("Worker converters must produce exactly one result.");
    }
    ctx.postMessage({
      type: "done",
      id: message.id,
      blob: result.blob,
      outputFilename: result.outputFilename,
      outputMimeType: result.outputMimeType,
    });
  } catch (error) {
    ctx.postMessage({
      type: "error",
      id: message.id,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}
