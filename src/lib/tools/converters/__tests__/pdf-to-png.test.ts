// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { twoPagePdfFixtureFile } from "@/test/fixtures";

/**
 * pdf.js needs a real canvas to rasterize, which jsdom lacks, so we mock
 * `pdfjs-dist` at the dynamic-import boundary and stub the canvas surface. This
 * exercises OUR converter logic: page count → results, per-page filenames,
 * DPI → canvas size, and page selection. The mock's viewport scales with the
 * requested scale so DPI differences are observable.
 */

const pdfjsMock = vi.hoisted(() => {
  const render = vi.fn(() => ({ promise: Promise.resolve() }));
  const makePage = () => ({
    getViewport: ({ scale }: { scale: number }) => ({
      width: 100 * scale,
      height: 80 * scale,
    }),
    render,
    cleanup: vi.fn(),
  });
  const state = { numPages: 2 };
  const pdf = {
    get numPages() {
      return state.numPages;
    },
    getPage: vi.fn(async () => makePage()),
    cleanup: vi.fn(async () => {}),
    destroy: vi.fn(async () => {}),
  };
  const getDocument = vi.fn(() => ({
    promise: Promise.resolve(pdf),
    destroy: vi.fn(async () => {}),
  }));
  const GlobalWorkerOptions = { workerSrc: "" };
  return { render, pdf, getDocument, GlobalWorkerOptions, state };
});

vi.mock("pdfjs-dist", () => ({
  getDocument: pdfjsMock.getDocument,
  GlobalWorkerOptions: pdfjsMock.GlobalWorkerOptions,
}));

const pdfToPng = (await import("@/lib/tools/converters/pdf-to-png")).default;

let createdCanvases: HTMLCanvasElement[] = [];

beforeEach(() => {
  createdCanvases = [];
  pdfjsMock.state.numPages = 2;

  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    {} as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
    (callback: BlobCallback, type?: string) => {
      callback(new Blob(["png"], { type: type ?? "image/png" }));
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
});

describe("pdf-to-png converter", () => {
  it("runs on the main thread (canvas rendering)", () => {
    expect(pdfToPng.runsOnMainThread).toBe(true);
    expect(pdfToPng.slug).toBe("pdf-to-png");
  });

  it("renders a 2-page PDF to 2 PNGs named _p1 and _p2", async () => {
    const results = await pdfToPng.convert(twoPagePdfFixtureFile("doc.pdf"), {
      outputFormat: "png",
    });
    if (!Array.isArray(results)) {
      throw new Error("expected an array of page results");
    }
    expect(results).toHaveLength(2);
    expect(results[0]?.outputFilename).toBe("doc_p1.png");
    expect(results[1]?.outputFilename).toBe("doc_p2.png");
    expect(results[0]?.outputMimeType).toBe("image/png");
    expect(results[0]?.blob.size).toBeGreaterThan(0);
  });

  it("renders a larger canvas at 300 DPI than at 72 DPI", async () => {
    const file = twoPagePdfFixtureFile("doc.pdf");

    await pdfToPng.convert(file, { outputFormat: "png", dpi: 72, pages: [1] });
    const width72 = createdCanvases.at(-1)?.width ?? 0;

    await pdfToPng.convert(file, { outputFormat: "png", dpi: 300, pages: [1] });
    const width300 = createdCanvases.at(-1)?.width ?? 0;

    expect(width72).toBe(100); // scale 1 → 100
    expect(width300).toBeGreaterThan(width72);
  });

  it("renders only the selected page", async () => {
    const results = await pdfToPng.convert(twoPagePdfFixtureFile("doc.pdf"), {
      outputFormat: "png",
      pages: [1],
    });
    if (!Array.isArray(results)) {
      throw new Error("expected an array of page results");
    }
    expect(results).toHaveLength(1);
    expect(results[0]?.outputFilename).toBe("doc_p1.png");
  });
});
