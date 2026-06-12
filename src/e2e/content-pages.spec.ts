import { test, expect } from "@playwright/test";

const POLICY_PAGES = ["/privacy", "/cookie-policy", "/about", "/contact"];

test.describe("policy / info pages", () => {
  for (const path of POLICY_PAGES) {
    test(`${path} renders with a 200 and a single h1`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toBeVisible();
    });
  }

  test("all policy pages are listed in the sitemap", async ({ request }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.status()).toBe(200);
    const xml = await response.text();
    for (const path of POLICY_PAGES) {
      expect(xml, `sitemap missing ${path}`).toContain(`${path}</loc>`);
    }
  });

  test("footer links to every policy page", async ({ page }) => {
    await page.goto("/");
    for (const path of POLICY_PAGES) {
      await expect(
        page.locator(`footer a[href="${path}"]`).first(),
      ).toHaveCount(1);
    }
  });
});
