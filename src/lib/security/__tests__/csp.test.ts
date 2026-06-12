import { describe, it, expect } from "vitest";
import { buildContentSecurityPolicy } from "@/lib/security/csp";

describe("buildContentSecurityPolicy", () => {
  const csp = buildContentSecurityPolicy("TESTNONCE123");

  it("includes the per-request nonce in script-src", () => {
    expect(csp).toContain("'nonce-TESTNONCE123'");
  });

  it("contains the required directives", () => {
    expect(csp).toContain("default-src 'self'");
    expect(csp).toMatch(/script-src [^;]*'self'/);
    expect(csp).toContain("worker-src 'self' blob:");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it("allows wasm instantiation but NOT blanket unsafe-eval", () => {
    expect(csp).toContain("'wasm-unsafe-eval'");
    expect(csp).not.toContain("'unsafe-eval'");
  });

  it("does not allow inline scripts (no unsafe-inline in script-src)", () => {
    const scriptSrc = csp
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith("script-src"));
    expect(scriptSrc).toBeDefined();
    expect(scriptSrc).not.toContain("'unsafe-inline'");
  });

  it("generates a different policy for a different nonce", () => {
    expect(buildContentSecurityPolicy("AAA")).not.toBe(
      buildContentSecurityPolicy("BBB"),
    );
  });
});
