import { test, expect } from "@playwright/test";

/**
 * "Production is alive" smoke test: the homepage and every tool page load, and a
 * real SVG → PNG conversion completes with a downloadable file — proving the
 * full client-side pipeline works end to end in a real browser.
 */

const TOOLS = [
  { slug: "heic-to-jpg", h1: "HEIC to JPG Converter" },
  { slug: "svg-to-png", h1: "SVG to PNG Converter" },
  { slug: "pdf-to-png", h1: "PDF to PNG Converter" },
];

test("homepage loads", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  // The global footer is present on every page.
  await expect(page.locator("footer")).toContainText("ConverterHub");
});

for (const tool of TOOLS) {
  test(`${tool.slug} loads with its H1 and a dropzone`, async ({ page }) => {
    const response = await page.goto(`/${tool.slug}`);
    expect(response?.status()).toBe(200);

    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText(tool.h1);

    await expect(
      page.getByRole("button", { name: /Select files to convert/ }),
    ).toBeVisible();
  });
}

test("SVG → PNG converts and downloads a .png", async ({ page }) => {
  await page.goto("/svg-to-png");

  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><circle cx="24" cy="24" r="20" fill="#10b981"/></svg>';
  await page.setInputFiles('input[type="file"]', {
    name: "smoke.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(svg),
  });

  await page.getByRole("button", { name: "Convert", exact: true }).click();

  // Per-file download is an icon button labelled "Download <filename>.png".
  const downloadButton = page.getByRole("button", {
    name: /^Download .+\.png$/,
  });
  await expect(downloadButton).toBeVisible({ timeout: 15_000 });

  const downloadPromise = page.waitForEvent("download");
  await downloadButton.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.png$/);
});
