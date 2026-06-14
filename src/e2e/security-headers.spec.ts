import { test, expect } from "@playwright/test";

test.describe("security headers + CSP", () => {
  test("GET / returns the security headers and a strict CSP", async ({
    request,
  }) => {
    const response = await request.get("/");
    expect(response.status()).toBe(200);
    const headers = response.headers();

    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["strict-transport-security"]).toContain("max-age=");
    expect(headers["permissions-policy"]).toContain("camera=()");

    const csp = headers["content-security-policy"];
    expect(csp).toBeTruthy();
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("worker-src 'self' blob:");
    // wasm allowed, blanket unsafe-eval NOT.
    expect(csp).toContain("'wasm-unsafe-eval'");
    expect(csp).not.toContain("'unsafe-eval' ");
    expect(csp).toMatch(/script-src[^;]*'nonce-/);
  });
});

test.describe("consent banner", () => {
  test("appears on first visit and not after accepting", async ({ page }) => {
    await page.goto("/");

    const banner = page.getByTestId("consent-banner");
    await expect(banner).toBeVisible();

    await page.getByRole("button", { name: "Accept" }).click();
    await expect(banner).toHaveCount(0);

    // After accepting, a reload should not show the banner again.
    await page.reload();
    await expect(page.getByTestId("consent-banner")).toHaveCount(0);
  });

  test("can be reopened via the footer Manage cookies link", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Reject non-essential" }).click();
    await expect(page.getByTestId("consent-banner")).toHaveCount(0);

    await page.getByRole("button", { name: "Manage cookies" }).click();
    await expect(page.getByTestId("consent-banner")).toBeVisible();
  });
});

test.describe("converters work with CSP active", () => {
  test("SVG → PNG converts client-side without CSP violations", async ({
    page,
  }) => {
    const cspErrors: string[] = [];
    page.on("console", (msg) => {
      if (
        msg.type() === "error" &&
        /content security policy/i.test(msg.text())
      ) {
        cspErrors.push(msg.text());
      }
    });
    page.on("pageerror", (error) => cspErrors.push(String(error)));

    await page.goto("/svg-to-png");

    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#4f46e5"/></svg>';
    await page.setInputFiles('input[type="file"]', {
      name: "test.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from(svg),
    });

    await page.getByRole("button", { name: "Convert", exact: true }).click();

    // A per-file Download (icon) button appears only after a successful conversion.
    await expect(
      page.getByRole("button", { name: /^Download .+\.png$/ }),
    ).toBeVisible({ timeout: 15_000 });

    expect(cspErrors, cspErrors.join("\n")).toEqual([]);
  });
});
