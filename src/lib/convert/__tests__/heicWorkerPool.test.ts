import { describe, it, expect, vi, afterEach } from "vitest";
import {
  convertHeicBatch,
  maxConcurrency,
  supportsHeicWorkerPool,
  type PoolWorker,
} from "@/lib/convert/heicWorkerPool";
import type {
  HeicWorkerRequest,
  HeicWorkerResponse,
} from "@/lib/convert/heicWorkerProtocol";

/**
 * The real worker (libheif WASM + OffscreenCanvas) can't run in Vitest, so we
 * inject a FAKE worker to test the pool's scheduling: order preservation,
 * per-file error collection, progress, and the sequential retry fallback.
 */

interface FakeOptions {
  /** Files whose decode always fails (a normal per-file error message). */
  failOn?: (fileName: string) => boolean;
  /** Files whose worker CRASHES on the first attempt but succeeds on retry. */
  crashOnce?: (fileName: string) => boolean;
  delay?: (id: number) => number;
}

/**
 * Returns a factory; all workers it produces share one `attempts` counter so the
 * "crash once" case can crash on attempt 1 and succeed on attempt 2 (the
 * sequential retry), even though those run on different worker instances.
 */
function fakeWorkerFactory(options: FakeOptions = {}): () => PoolWorker {
  const attempts = new Map<string, number>();
  return () => {
    const messageListeners = new Set<
      (event: MessageEvent<HeicWorkerResponse>) => void
    >();
    const errorListeners = new Set<(event: Event) => void>();
    return {
      postMessage(message: HeicWorkerRequest) {
        const attempt = (attempts.get(message.fileName) ?? 0) + 1;
        attempts.set(message.fileName, attempt);
        const isPng = message.outputFormat === "png";
        const crashes = attempt === 1 && options.crashOnce?.(message.fileName);
        const fails = options.failOn?.(message.fileName);

        const respond = () => {
          if (crashes) {
            for (const listener of errorListeners) listener(new Event("error"));
            return;
          }
          const response: HeicWorkerResponse = fails
            ? { type: "error", id: message.id, message: "decode failed" }
            : {
                type: "done",
                id: message.id,
                blob: new Blob([`x${message.id}`], {
                  type: isPng ? "image/png" : "image/jpeg",
                }),
                outputMimeType: isPng ? "image/png" : "image/jpeg",
                ext: isPng ? ".png" : ".jpg",
              };
          for (const listener of messageListeners) {
            listener({ data: response } as MessageEvent<HeicWorkerResponse>);
          }
        };
        setTimeout(respond, options.delay ? options.delay(message.id) : 0);
      },
      addEventListener(type: string, listener: (event: never) => void) {
        if (type === "message") {
          messageListeners.add(
            listener as (event: MessageEvent<HeicWorkerResponse>) => void,
          );
        } else {
          errorListeners.add(listener as (event: Event) => void);
        }
      },
      removeEventListener(type: string, listener: (event: never) => void) {
        if (type === "message") {
          messageListeners.delete(
            listener as (event: MessageEvent<HeicWorkerResponse>) => void,
          );
        } else {
          errorListeners.delete(listener as (event: Event) => void);
        }
      },
      terminate() {},
    } as PoolWorker;
  };
}

const heicFile = (name: string) =>
  new File([new Uint8Array([0, 0, 0, 0])], name, { type: "image/heic" });

describe("supportsHeicWorkerPool", () => {
  it("is false where Workers/OffscreenCanvas are unavailable (Node)", () => {
    expect(supportsHeicWorkerPool()).toBe(false);
  });
});

describe("maxConcurrency (memory ceiling)", () => {
  afterEach(() => vi.unstubAllGlobals());

  const stubNavigator = (nav: Record<string, unknown>) =>
    vi.stubGlobal("navigator", nav);

  it("pins mobile devices to one file at a time", () => {
    stubNavigator({
      userAgentData: { mobile: true },
      hardwareConcurrency: 8,
      deviceMemory: 8,
    });
    expect(maxConcurrency(100)).toBe(1);
  });

  it("pins mobile (UA string) to one even with many cores", () => {
    stubNavigator({
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148",
      hardwareConcurrency: 6,
    });
    expect(maxConcurrency(100)).toBe(1);
  });

  it("pins low-RAM (≤4GB) machines to one", () => {
    stubNavigator({
      userAgent: "desktop",
      deviceMemory: 4,
      hardwareConcurrency: 8,
    });
    expect(maxConcurrency(100)).toBe(1);
  });

  it("allows a conservative ceiling on roomy desktops", () => {
    stubNavigator({
      userAgent: "desktop",
      deviceMemory: 16,
      hardwareConcurrency: 8,
    });
    expect(maxConcurrency(100)).toBe(4); // capped by MAX_WORKERS
  });

  it("never exceeds the file count", () => {
    stubNavigator({
      userAgent: "desktop",
      deviceMemory: 16,
      hardwareConcurrency: 8,
    });
    expect(maxConcurrency(2)).toBe(2);
  });
});

describe("convertHeicBatch (pool scheduling)", () => {
  it("converts every file, in order, with .jpg names", async () => {
    const files = [1, 2, 3, 4, 5].map((i) => heicFile(`IMG_${i}.heic`));
    const { results, errors } = await convertHeicBatch(
      files,
      { outputFormat: "jpg", quality: 0.9 },
      undefined,
      fakeWorkerFactory(),
    );
    expect(errors).toHaveLength(0);
    expect(results.map((r) => r.outputFilename)).toEqual([
      "IMG_1.jpg",
      "IMG_2.jpg",
      "IMG_3.jpg",
      "IMG_4.jpg",
      "IMG_5.jpg",
    ]);
    expect(results[0]?.outputMimeType).toBe("image/jpeg");
  });

  it("preserves order even when later files finish first", async () => {
    const files = [1, 2, 3, 4, 5, 6].map((i) => heicFile(`p${i}.heic`));
    const { results } = await convertHeicBatch(
      files,
      { outputFormat: "png" },
      undefined,
      // Higher id → shorter delay → finishes sooner.
      fakeWorkerFactory({ delay: (id) => Math.max(0, 20 - id) }),
    );
    expect(results.map((r) => r.outputFilename)).toEqual([
      "p1.png",
      "p2.png",
      "p3.png",
      "p4.png",
      "p5.png",
      "p6.png",
    ]);
  });

  it("collects per-file errors and still returns the successes", async () => {
    const files = ["a.heic", "bad.heic", "c.heic"].map(heicFile);
    const { results, errors } = await convertHeicBatch(
      files,
      { outputFormat: "jpg" },
      undefined,
      fakeWorkerFactory({ failOn: (name) => name === "bad.heic" }),
    );
    expect(results.map((r) => r.outputFilename)).toEqual(["a.jpg", "c.jpg"]);
    expect(errors).toHaveLength(1);
    expect(errors[0]?.file).toBe("bad.heic");
  });

  it("retries one-by-one after a worker crashes under memory pressure", async () => {
    // "crashy" kills its worker on the first attempt (the memory signal); the
    // scheduler must drop to sequential and retry it alone, so it ends up in
    // results, not errors.
    const files = ["a.heic", "crashy.heic", "c.heic", "d.heic"].map(heicFile);
    const { results, errors } = await convertHeicBatch(
      files,
      { outputFormat: "jpg" },
      undefined,
      fakeWorkerFactory({ crashOnce: (name) => name === "crashy.heic" }),
    );
    expect(errors).toHaveLength(0);
    expect(results.map((r) => r.outputFilename).sort()).toEqual([
      "a.jpg",
      "c.jpg",
      "crashy.jpg",
      "d.jpg",
    ]);
  });

  it("reports progress for every file, ending at total", async () => {
    const files = Array.from({ length: 12 }, (_, i) => heicFile(`f${i}.heic`));
    let lastCompleted = 0;
    const { results } = await convertHeicBatch(
      files,
      { outputFormat: "jpg" },
      (p) => {
        lastCompleted = p.completed;
        expect(p.total).toBe(12);
      },
      fakeWorkerFactory(),
    );
    expect(results).toHaveLength(12);
    expect(lastCompleted).toBe(12);
  });
});
