import { describe, it, expect, vi, afterEach } from "vitest";

/**
 * The provider is the ONLY ad-network-specific file. These tests pin its safety
 * gate: ads are configured/served only in production with a publisher id, and
 * `renderAd` yields nothing otherwise (so dev/staging/preview never serve ads).
 */

// next/script is a client component; stub it so importing the module in Node is safe.
vi.mock("next/script", () => ({ default: () => null }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function loadProvider() {
  return import("@/lib/ads/provider");
}

describe("ad provider", () => {
  it("does not serve ads outside production", async () => {
    const { isAdNetworkConfigured, renderAd } = await loadProvider();
    expect(isAdNetworkConfigured()).toBe(false);
    expect(renderAd("top")).toBeNull();
    expect(renderAd("below-content")).toBeNull();
  });

  it("stays unconfigured in production WITHOUT a publisher id", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.resetModules();
    const { isAdNetworkConfigured, renderAd } = await loadProvider();
    expect(isAdNetworkConfigured()).toBe(false);
    expect(renderAd("top")).toBeNull();
  });

  it("serves ads only when production AND a publisher id are present", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_ADSENSE_CLIENT", "ca-pub-1234567890123456");
    vi.resetModules();
    const { isAdNetworkConfigured, renderAd } = await loadProvider();
    expect(isAdNetworkConfigured()).toBe(true);
    const ad = renderAd("top");
    expect(ad).not.toBeNull();
    expect(typeof ad).toBe("object");
  });
});
