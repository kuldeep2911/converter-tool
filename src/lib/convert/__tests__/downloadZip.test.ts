// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";

// jsdom's Blob isn't fully readable by client-zip (the real zip-building is
// covered by `buildZipBlob` in engine.test.ts under Node). Here we only care
// that the fallback PATH runs, so stub client-zip to a deterministic blob.
vi.mock("client-zip", () => ({
  downloadZip: () => ({
    body: null,
    blob: async () => new Blob(["zip-bytes"], { type: "application/zip" }),
  }),
}));

import { downloadResultsAsZip } from "@/lib/convert/engine";

/**
 * The "Download all as ZIP" save flow. On Chromium the ZIP is streamed straight
 * to the file the user picks (File System Access API). These tests cover what
 * happens when that streamed save FAILS after the picker was granted — the case
 * that used to surface as "Could not create the ZIP" with no recovery.
 */

const pngResult = (name: string) => ({
  blob: new Blob([`data-${name}`], { type: "image/png" }),
  outputFilename: name,
  outputMimeType: "image/png",
});

const setPicker = (value: unknown) => {
  (window as unknown as Record<string, unknown>).showSaveFilePicker = value;
};

afterEach(() => {
  delete (window as unknown as Record<string, unknown>).showSaveFilePicker;
  vi.restoreAllMocks();
});

describe("downloadResultsAsZip", () => {
  it("falls back to an in-memory download when the streamed save fails post-pick", async () => {
    // Picker granted, but the write target fails — previously this escaped
    // uncaught because only the picker call was wrapped.
    setPicker(
      vi.fn(async () => ({
        createWritable: async () => {
          throw new DOMException("write blocked", "NotAllowedError");
        },
      })),
    );
    URL.createObjectURL = vi.fn(() => "blob:mock");
    URL.revokeObjectURL = vi.fn();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    const ok = await downloadResultsAsZip(
      [pngResult("a.png"), pngResult("b.png")],
      "out.zip",
    );

    expect(ok).toBe(true); // recovered rather than throwing
    expect(click).toHaveBeenCalledTimes(1); // fallback anchor download fired
  });

  it("returns false without downloading when the user cancels the picker", async () => {
    setPicker(
      vi.fn(async () => {
        throw new DOMException("dismissed", "AbortError");
      }),
    );
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    const ok = await downloadResultsAsZip([pngResult("a.png")], "out.zip");

    expect(ok).toBe(false);
    expect(click).not.toHaveBeenCalled();
  });
});
