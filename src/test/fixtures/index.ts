import { readFileSync } from "node:fs";

/**
 * Tiny, real-enough file fixtures for validation/conversion tests.
 *
 * The SVG is a real on-disk asset (`sample.svg`); the HEIC/PDF fixtures are
 * built from authentic leading bytes (an ISO-BMFF `ftyp` box and a `%PDF`
 * header) so magic-byte validation exercises genuine signatures without
 * committing large binaries.
 */

/** Raw text of the on-disk sample SVG fixture. */
export function svgFixtureText(): string {
  return readFileSync(new URL("./sample.svg", import.meta.url), "utf8");
}

/** A valid SVG `File`. */
export function svgFixtureFile(name = "sample.svg"): File {
  return new File([svgFixtureText()], name, { type: "image/svg+xml" });
}

/** A `File` whose bytes start with a real HEIC `ftyp` box. */
export function heicFixtureFile(name = "photo.heic"): File {
  const header = new Uint8Array([
    0x00, 0x00, 0x00, 0x18, // box size (24)
    0x66, 0x74, 0x79, 0x70, // "ftyp"
    0x68, 0x65, 0x69, 0x63, // major brand "heic"
    0x00, 0x00, 0x00, 0x00, // minor version
    0x68, 0x65, 0x69, 0x63, // compatible brand "heic"
    0x6d, 0x69, 0x66, 0x31, // compatible brand "mif1"
  ]);
  return new File([header], name, { type: "image/heic" });
}

/** A tiny valid-enough PDF `File` (starts with "%PDF"). */
export function pdfFixtureFile(name = "doc.pdf"): File {
  const content = "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n";
  return new File([content], name, { type: "application/pdf" });
}

/**
 * A minimal 2-page PDF `File` (catalog → pages tree with two page nodes). The
 * structure is genuine 2-page markup; pdf.js parsing is mocked in tests, so the
 * exact xref is not relied upon here.
 */
export function twoPagePdfFixtureFile(name = "sample.pdf"): File {
  const content = [
    "%PDF-1.4",
    "1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj",
    "2 0 obj<</Type/Pages/Kids[3 0 R 4 0 R]/Count 2>>endobj",
    "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj",
    "4 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj",
    "trailer<</Root 1 0 R>>",
    "%%EOF",
    "",
  ].join("\n");
  return new File([content], name, { type: "application/pdf" });
}
