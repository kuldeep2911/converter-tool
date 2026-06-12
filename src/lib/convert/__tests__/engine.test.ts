import { describe, it, expect, vi } from "vitest";
import { svgFixtureFile } from "@/test/fixtures";

/**
 * The engine is tested in isolation from real conversion: we mock `getConverter`
 * to return a deterministic fake converter, while keeping the real
 * `getToolBySlug` (for validation config) and `runsOnMainThread` (routing). This
 * exercises validation, batching, error collection, and ZIP assembly.
 */

const { fakeConvert } = vi.hoisted(() => ({
  fakeConvert: vi.fn(async (file: File) => ({
    blob: new Blob([`png:${file.name}`], { type: "image/png" }),
    outputFilename: file.name.replace(/\.svg$/i, ".png"),
    outputMimeType: "image/png",
  })),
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

const { convertOne, convertMany } = await import("@/lib/convert/engine");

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
  it("zips multiple successful results into one Blob", async () => {
    const files = [svgFixtureFile("a.svg"), svgFixtureFile("b.svg")];
    const outcome = await convertMany("svg-to-png", files, { outputFormat: "png" });

    expect(outcome.results).toHaveLength(2);
    expect(outcome.errors).toHaveLength(0);
    expect(outcome.zipBlob).toBeInstanceOf(Blob);
    expect((outcome.zipBlob as Blob).size).toBeGreaterThan(0);
    expect(outcome.zipFilename).toBe("svg-to-png-converted.zip");
  });

  it("does not zip a single result", async () => {
    const outcome = await convertMany("svg-to-png", [svgFixtureFile("solo.svg")], {
      outputFormat: "png",
    });
    expect(outcome.results).toHaveLength(1);
    expect(outcome.zipBlob).toBeUndefined();
    expect(outcome.zipFilename).toBeUndefined();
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
