import type {
  HeicWorkerRequest,
  HeicWorkerResponse,
} from "@/lib/convert/heicWorkerProtocol";

/**
 * HEIC → JPG/PNG conversion Web Worker (one of a pool).
 *
 * This is what makes large HEIC batches genuinely parallel: each worker decodes
 * on its OWN thread. It uses the CSP-safe `heic-to/csp` build's `type: "bitmap"`
 * path — `libheif decode → ImageData → createImageBitmap` — which is entirely
 * DOM-free, then encodes with an `OffscreenCanvas`. No `document`, no
 * `unsafe-eval`; only `wasm-unsafe-eval` (already allowed) for libheif.
 *
 * Memory matters a great deal here: a single full-resolution frame is ~4 bytes
 * per pixel (≈48MB for a 12MP photo, ≈190MB for a 48MP one). We move the decoded
 * bitmap into the canvas with a ZERO-COPY `transferFromImageBitmap` rather than
 * `drawImage`, which would allocate a second full-resolution buffer alongside
 * the bitmap and is a prime cause of tab crashes on low-RAM / mobile devices.
 *
 * The heavy `heic-to/csp` module (incl. ~2.9MB WASM) is dynamically imported
 * inside the handler, so it loads per worker only when a conversion runs.
 */

interface WorkerScope {
  postMessage(message: HeicWorkerResponse): void;
  addEventListener(
    type: "message",
    listener: (event: MessageEvent<HeicWorkerRequest>) => void,
  ): void;
}

const ctx = self as unknown as WorkerScope;

ctx.addEventListener("message", (event) => {
  const request = event.data;
  if (!request || request.type !== "convert") {
    return;
  }
  void handleConvert(request);
});

async function handleConvert(request: HeicWorkerRequest): Promise<void> {
  try {
    const { heicTo } = await import("heic-to/csp");

    const file = new File([request.fileBuffer], request.fileName, {
      type: request.fileType,
    });

    // Decode to an ImageBitmap via the DOM-free bitmap path.
    const bitmap = await heicTo({ blob: file, type: "bitmap" });

    const isPng = request.outputFormat.toLowerCase() === "png";
    const mime = isPng ? "image/png" : "image/jpeg";

    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);

    // Zero-copy: move the bitmap's pixel buffer into the canvas. This consumes
    // `bitmap` (no separate copy lives alongside the canvas). Fall back to a 2D
    // draw only where `bitmaprenderer` is unavailable.
    const renderer = canvas.getContext("bitmaprenderer");
    if (renderer) {
      renderer.transferFromImageBitmap(bitmap);
    } else {
      const context = canvas.getContext("2d");
      if (!context) {
        bitmap.close();
        throw new Error("OffscreenCanvas 2D context is not available.");
      }
      context.drawImage(bitmap, 0, 0);
      bitmap.close();
    }

    const blob = await canvas.convertToBlob(
      isPng ? { type: mime } : { type: mime, quality: request.quality },
    );

    // Release the full-resolution backing store immediately, so this worker's
    // footprint drops back down before it picks up the next file instead of
    // holding a large canvas until the next GC.
    canvas.width = 0;
    canvas.height = 0;

    ctx.postMessage({
      type: "done",
      id: request.id,
      blob,
      outputMimeType: mime,
      ext: isPng ? ".png" : ".jpg",
    });
  } catch (error) {
    ctx.postMessage({
      type: "error",
      id: request.id,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}
