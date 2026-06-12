import { describe, it, expect } from "vitest";
import {
  FileValidationError,
  type ValidationErrorCode,
  validateBatch,
  validateFile,
} from "@/lib/convert/validate";
import { svgToPngConfig } from "@/lib/tools/configs/svg-to-png";
import { heicToJpgConfig } from "@/lib/tools/configs/heic-to-jpg";
import { pdfToPngConfig } from "@/lib/tools/configs/pdf-to-png";
import {
  heicFixtureFile,
  pdfFixtureFile,
  svgFixtureFile,
  svgFixtureText,
} from "@/test/fixtures";

/** Run `validateFile` and return the typed error code, or undefined if valid. */
async function codeOf(promise: Promise<void>): Promise<ValidationErrorCode | "OK"> {
  try {
    await promise;
    return "OK";
  } catch (error) {
    return error instanceof FileValidationError ? error.code : "OK";
  }
}

const svgInput = svgToPngConfig.input;

describe("validateFile", () => {
  it("accepts valid SVG, HEIC, and PDF fixtures", async () => {
    await expect(validateFile(svgFixtureFile(), svgInput)).resolves.toBeUndefined();
    await expect(
      validateFile(heicFixtureFile(), heicToJpgConfig.input),
    ).resolves.toBeUndefined();
    await expect(
      validateFile(pdfFixtureFile(), pdfToPngConfig.input),
    ).resolves.toBeUndefined();
  });

  it("rejects a wrong extension", async () => {
    const wrongExt = new File([svgFixtureText()], "drawing.txt", {
      type: "image/svg+xml",
    });
    expect(await codeOf(validateFile(wrongExt, svgInput))).toBe("EXTENSION");
  });

  it("rejects wrong magic bytes (renamed non-SVG)", async () => {
    const fakeSvg = new File(["this is plainly not an svg document"], "fake.svg", {
      type: "image/svg+xml",
    });
    expect(await codeOf(validateFile(fakeSvg, svgInput))).toBe("MAGIC_BYTES");
  });

  it("rejects an oversized file", async () => {
    const tinyCapInput = { ...svgInput, maxFileSizeMB: 0.00001 };
    expect(await codeOf(validateFile(svgFixtureFile(), tinyCapInput))).toBe(
      "FILE_TOO_LARGE",
    );
  });

  it("rejects an empty file", async () => {
    const empty = new File([], "empty.svg", { type: "image/svg+xml" });
    expect(await codeOf(validateFile(empty, svgInput))).toBe("EMPTY");
  });
});

describe("validateBatch", () => {
  it("accepts a batch within the cap", () => {
    expect(() => validateBatch([svgFixtureFile()], svgInput)).not.toThrow();
  });

  it("rejects too many files", () => {
    const tooMany = Array.from({ length: svgInput.maxBatchFiles + 1 }, () =>
      svgFixtureFile(),
    );
    try {
      validateBatch(tooMany, svgInput);
      throw new Error("expected validateBatch to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(FileValidationError);
      expect((error as FileValidationError).code).toBe("TOO_MANY_FILES");
    }
  });
});
