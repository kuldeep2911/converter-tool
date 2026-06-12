// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import svgToPng, { sanitizeSvg } from "@/lib/tools/converters/svg-to-png";

/**
 * jsdom has no real image decoding or canvas rasterization, so we stub `Image`
 * and the canvas surface. This lets us assert the converter's contract
 * (filename, PNG blob, scale, transparency) and — by capturing the data URL fed
 * to the Image — that the SVG was sanitized BEFORE rendering.
 */

const capturedImageSrcs: string[] = [];

class MockImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  width = 120;
  height = 90;
  naturalWidth = 120;
  naturalHeight = 90;
  private internalSrc = "";
  set src(value: string) {
    this.internalSrc = value;
    capturedImageSrcs.push(value);
    queueMicrotask(() => this.onload?.());
  }
  get src(): string {
    return this.internalSrc;
  }
}

let createdCanvases: HTMLCanvasElement[] = [];
let fillRectSpy: ReturnType<typeof vi.fn>;

beforeEach(() => {
  capturedImageSrcs.length = 0;
  createdCanvases = [];
  vi.stubGlobal("Image", MockImage);

  fillRectSpy = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    clearRect: vi.fn(),
    drawImage: vi.fn(),
    fillRect: fillRectSpy,
  } as unknown as CanvasRenderingContext2D);

  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
    (callback: BlobCallback, type?: string) => {
      callback(new Blob(["fake-png-bytes"], { type: type ?? "image/png" }));
    },
  );

  const realCreateElement = document.createElement.bind(document);
  vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
    const element = realCreateElement(tag);
    if (tag === "canvas") {
      createdCanvases.push(element as HTMLCanvasElement);
    }
    return element;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const VALID_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="90"><rect width="120" height="90" fill="#4f46e5"/></svg>`;

describe("svg-to-png converter", () => {
  it("declares it must run on the main thread", () => {
    expect(svgToPng.runsOnMainThread).toBe(true);
    expect(svgToPng.slug).toBe("svg-to-png");
  });

  it("converts a valid SVG to a PNG blob with the correct filename", async () => {
    const file = new File([VALID_SVG], "logo.svg", { type: "image/svg+xml" });
    const output = await svgToPng.convert(file, { outputFormat: "png" });
    const result = Array.isArray(output) ? output[0]! : output;

    expect(result.outputMimeType).toBe("image/png");
    expect(result.outputFilename).toBe("logo.png");
    expect(result.blob.type).toBe("image/png");
    expect(result.blob.size).toBeGreaterThan(0);
  });

  it("scales the canvas by the requested multiplier", async () => {
    const file = new File([VALID_SVG], "logo.svg", { type: "image/svg+xml" });
    await svgToPng.convert(file, { outputFormat: "png", scale: 2 });

    const canvas = createdCanvases.at(-1);
    expect(canvas?.width).toBe(240); // 120 × 2
    expect(canvas?.height).toBe(180); // 90 × 2
  });

  it("preserves transparency (never fills a background)", async () => {
    const file = new File([VALID_SVG], "logo.svg", { type: "image/svg+xml" });
    await svgToPng.convert(file, { outputFormat: "png" });
    expect(fillRectSpy).not.toHaveBeenCalled();
  });

  it("sanitizes a script-injected SVG before rendering", async () => {
    const malicious = `<svg xmlns="http://www.w3.org/2000/svg"><script>alert('xss')</script><rect width="10" height="10"/></svg>`;

    // Direct sanitization contract.
    expect(sanitizeSvg(malicious).toLowerCase()).not.toContain("<script");

    // And the markup actually handed to the renderer is clean.
    const file = new File([malicious], "evil.svg", { type: "image/svg+xml" });
    await svgToPng.convert(file, { outputFormat: "png" });

    const lastSrc = capturedImageSrcs.at(-1) ?? "";
    const decoded = decodeURIComponent(
      lastSrc.replace(/^data:image\/svg\+xml;charset=utf-8,/, ""),
    );
    expect(decoded.toLowerCase()).not.toContain("<script");
  });
});
