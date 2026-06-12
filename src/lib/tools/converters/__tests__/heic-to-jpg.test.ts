import { describe, it, expect, vi } from "vitest";
import { heicFixtureFile } from "@/test/fixtures";

/**
 * The real libheif WASM cannot run (and decode an authentic HEIC) inside the
 * test environment, so we mock `heic-to/csp` at the dynamic-import boundary.
 * That lets us assert OUR converter's contract: it picks the right MIME/
 * extension, forwards the quality option for JPEG, and skips quality for PNG.
 * The mock simulates quality affecting output size.
 */

const { mockHeicTo } = vi.hoisted(() => ({
  mockHeicTo: vi.fn(
    async (args: { blob: Blob; type: string; quality?: number }) => {
      // PNG is lossless (ignores quality); JPEG size scales with quality.
      const size =
        args.type === "image/png"
          ? 500
          : Math.max(1, Math.round((args.quality ?? 0.92) * 1000));
      return new Blob([new Uint8Array(size)], { type: args.type });
    },
  ),
}));

vi.mock("heic-to/csp", () => ({
  heicTo: mockHeicTo,
  isHeic: vi.fn(async () => true),
}));

const heicToJpg = (await import("@/lib/tools/converters/heic-to-jpg")).default;

describe("heic-to-jpg converter", () => {
  it("runs on the main thread (CSP-safe build needs the DOM)", () => {
    expect(heicToJpg.runsOnMainThread).toBe(true);
    expect(heicToJpg.slug).toBe("heic-to-jpg");
  });

  it("converts HEIC to a JPEG blob with a .jpg filename", async () => {
    const result = await heicToJpg.convert(heicFixtureFile("photo.heic"), {
      outputFormat: "jpg",
    });
    const single = Array.isArray(result) ? result[0]! : result;

    expect(single.outputMimeType).toBe("image/jpeg");
    expect(single.outputFilename).toBe("photo.jpg");
    expect(single.blob.type).toBe("image/jpeg");
    expect(single.blob.size).toBeGreaterThan(0);
  });

  it("forwards the quality option (higher quality → larger output)", async () => {
    const low = await heicToJpg.convert(heicFixtureFile(), {
      outputFormat: "jpg",
      quality: 0.2,
    });
    const high = await heicToJpg.convert(heicFixtureFile(), {
      outputFormat: "jpg",
      quality: 0.9,
    });
    const lowSize = (Array.isArray(low) ? low[0]! : low).blob.size;
    const highSize = (Array.isArray(high) ? high[0]! : high).blob.size;
    expect(highSize).toBeGreaterThan(lowSize);
  });

  it("supports the PNG output path (no quality, .png filename)", async () => {
    const result = await heicToJpg.convert(heicFixtureFile("img.heic"), {
      outputFormat: "png",
    });
    const single = Array.isArray(result) ? result[0]! : result;

    expect(single.outputMimeType).toBe("image/png");
    expect(single.outputFilename).toBe("img.png");

    // PNG call must not pass a quality argument.
    const pngCall = mockHeicTo.mock.calls.find(
      ([args]) => args.type === "image/png",
    );
    expect(pngCall?.[0].quality).toBeUndefined();
  });
});
