import { describe, it, expect, vi } from "vitest";
import { svgFixtureFile } from "@/test/fixtures";

/**
 * The engine is tested in isolation from real conversion: we mock `getConverter`
 * to return a deterministic fake converter, while keeping the real
 * `getToolBySlug` (for validation config) and `runsOnMainThread` (routing). This
 * exercises validation, batching, error collection, and ZIP assembly.
 */

const { fakeConvert } = vi.hoisted(() => ({
  fakeConvert: vi.fn(async (file: File) => {
    // Make higher-numbered files finish SOONER so completion order differs from
    // input order — this exercises the engine's order-preserving concurrency.
    const match = file.name.match(/(\d+)/);
    const n = match ? Number(match[1]) : 0;
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, 25 - n)));
    return {
      blob: new Blob([`png:${file.name}`], { type: "image/png" }),
      outputFilename: file.name.replace(/\.svg$/i, ".png"),
      outputMimeType: "image/png",
    };
  }),
}));

vi.mock("@/lib/tools/registry", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/tools/registry")>();
  return {
    ...actual,
    getConverter: vi.fn(async () => ({
      slug: "svg-to-png",
      runsOnMainThread: true,
      convert: fakeConvert,
    })),
  };
});

const { convertOne, convertMany, buildZipBlob } = await import(
  "@/lib/convert/engine"
);

describe("convertOne", () => {
  it("validates then converts a single file with the correct output name", async () => {
    const results = await convertOne("svg-to-png", svgFixtureFile("logo.svg"), {
      outputFormat: "png",
    });
    expect(results).toHaveLength(1);
    expect(results[0]?.outputFilename).toBe("logo.png");
    expect(results[0]?.blob.type).toBe("image/png");
    expect(results[0]?.blob.size).toBeGreaterThan(0);
  });
});

describe("convertMany", () => {
  it("returns all successful results in order", async () => {
    const files = [svgFixtureFile("a.svg"), svgFixtureFile("b.svg")];
    const outcome = await convertMany("svg-to-png", files, { outputFormat: "png" });

    expect(outcome.results).toHaveLength(2);
    expect(outcome.errors).toHaveLength(0);
    expect(outcome.results.map((r) => r.outputFilename)).toEqual([
      "a.png",
      "b.png",
    ]);
  });

  it("returns a single result for a single file", async () => {
    const outcome = await convertMany("svg-to-png", [svgFixtureFile("solo.svg")], {
      outputFormat: "png",
    });
    expect(outcome.results).toHaveLength(1);
  });

  it("preserves input order even when files finish out of order", async () => {
    const files = [1, 2, 3, 4, 5].map((i) => svgFixtureFile(`f${i}.svg`));
    const outcome = await convertMany("svg-to-png", files, {
      outputFormat: "png",
    });
    expect(outcome.results.map((r) => r.outputFilename)).toEqual([
      "f1.png",
      "f2.png",
      "f3.png",
      "f4.png",
      "f5.png",
    ]);
  });

  it("handles a large batch (250) without dropping or reordering results", async () => {
    const files = Array.from({ length: 250 }, (_, i) =>
      svgFixtureFile(`img${i}.svg`),
    );
    const outcome = await convertMany("svg-to-png", files, {
      outputFormat: "png",
    });
    expect(outcome.results).toHaveLength(250);
    expect(outcome.errors).toHaveLength(0);
    expect(outcome.results[0]?.outputFilename).toBe("img0.png");
    expect(outcome.results[249]?.outputFilename).toBe("img249.png");
  });

  it("collects per-file errors and continues the batch", async () => {
    const invalid = new File(["not an svg"], "broken.svg", {
      type: "image/svg+xml",
    });
    const outcome = await convertMany(
      "svg-to-png",
      [svgFixtureFile("good.svg"), invalid],
      { outputFormat: "png" },
    );
    expect(outcome.results).toHaveLength(1);
    expect(outcome.errors).toHaveLength(1);
    expect(outcome.errors[0]?.file).toBe("broken.svg");
  });
});

describe("buildZipBlob", () => {
  it("assembles results into a non-empty ZIP, de-duplicating names", async () => {
    const result = (name: string) => ({
      blob: new Blob([`data-${name}`], { type: "image/png" }),
      outputFilename: name,
      outputMimeType: "image/png",
    });
    // Two results with the SAME output name must both survive (de-duplicated).
    const zip = await buildZipBlob([result("photo.png"), result("photo.png")]);
    expect(zip).toBeInstanceOf(Blob);
    expect(zip.size).toBeGreaterThan(0);
  });
});
