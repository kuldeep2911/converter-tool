// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act, cleanup } from "@testing-library/react";
import { AdSlot } from "@/components/ads/AdSlot";
import { isAdNetworkConfigured, renderAd } from "@/lib/ads/provider";

vi.mock("@/lib/ads/provider", () => ({
  isAdNetworkConfigured: vi.fn(),
  renderAd: vi.fn(),
}));
vi.mock("@/components/consent/useConsent", () => ({
  useConsent: () => "granted",
}));

const mockIsConfigured = vi.mocked(isAdNetworkConfigured);
const mockRenderAd = vi.mocked(renderAd);

// Capture IntersectionObserver instances so tests can trigger intersection.
let observers: Array<{ cb: IntersectionObserverCallback }> = [];

class MockIntersectionObserver {
  cb: IntersectionObserverCallback;
  constructor(cb: IntersectionObserverCallback) {
    this.cb = cb;
    observers.push(this);
  }
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

beforeEach(() => {
  observers = [];
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  mockRenderAd.mockReturnValue(<span data-testid="ad-unit">ad</span>);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function triggerIntersection() {
  act(() => {
    for (const observer of observers) {
      observer.cb(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        observer as unknown as IntersectionObserver,
      );
    }
  });
}

describe("AdSlot", () => {
  it("reserves the min-height even when no ad is shown", () => {
    mockIsConfigured.mockReturnValue(false);
    render(<AdSlot placement="top" reservedHeight={250} />);

    const slot = document.querySelector<HTMLElement>(
      '[data-ad-placement="top"]',
    );
    expect(slot).not.toBeNull();
    expect(slot?.style.minHeight).toBe("250px");
    expect(screen.queryByTestId("ad-unit")).toBeNull();
  });

  it("a non-lazy slot renders the ad immediately when configured + consented", () => {
    mockIsConfigured.mockReturnValue(true);
    render(<AdSlot placement="top" reservedHeight={90} />);
    expect(screen.queryByTestId("ad-unit")).not.toBeNull();
  });

  it("a lazy below-fold slot does not initialize until it intersects", () => {
    mockIsConfigured.mockReturnValue(true);
    render(<AdSlot placement="below-content" reservedHeight={250} lazy />);

    // Not in view yet → no ad, but space is still reserved.
    expect(screen.queryByTestId("ad-unit")).toBeNull();
    const slot = document.querySelector<HTMLElement>(
      '[data-ad-placement="below-content"]',
    );
    expect(slot?.style.minHeight).toBe("250px");

    // Scroll it into view → it initializes.
    triggerIntersection();
    expect(screen.queryByTestId("ad-unit")).not.toBeNull();
  });
});
