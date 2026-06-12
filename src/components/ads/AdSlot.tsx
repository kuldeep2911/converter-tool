"use client";

import { useEffect, useRef, useState } from "react";
import { isAdNetworkConfigured, renderAd } from "@/lib/ads/provider";
import { useConsent } from "@/components/consent/useConsent";
import type { AdPlacement } from "@/lib/ads/types";

interface AdSlotProps {
  placement: AdPlacement;
  /** Reserved height in pixels. ALWAYS applied so the slot causes zero CLS. */
  reservedHeight: number;
  /**
   * When true, the slot only initializes once it scrolls near the viewport
   * (below-the-fold slots). Top/in-result slots load eagerly.
   */
  lazy?: boolean;
}

/**
 * When set (`NEXT_PUBLIC_ADS_FILLER=1`), slots paint a visible filler of the
 * reserved size instead of a real ad. Used only to exercise Core Web Vitals
 * (especially CLS) under Lighthouse CI without serving live ads.
 */
const ADS_FILLER = process.env.NEXT_PUBLIC_ADS_FILLER === "1";

/**
 * Provider-agnostic, space-reserving ad container.
 *
 * The wrapper ALWAYS reserves `reservedHeight` via inline `minHeight`, whether
 * or not an ad fills it — the core CLS protection. An ad is only rendered when
 * the network is configured (production + publisher id), the user has granted
 * consent, and (for lazy slots) the slot is near the viewport. Switching ad
 * networks touches only `@/lib/ads/provider`, never this file.
 */
export function AdSlot({ placement, reservedHeight, lazy = false }: AdSlotProps) {
  const consent = useConsent();
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(!lazy);

  useEffect(() => {
    if (!lazy || inView) {
      return;
    }
    const element = containerRef.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      // No observer support → fail open and allow the slot to initialize.
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [lazy, inView]);

  const adContent = (() => {
    if (!inView) {
      return null;
    }
    if (ADS_FILLER) {
      return (
        <div
          data-ad-filler="true"
          aria-hidden="true"
          style={{ width: "100%", height: reservedHeight }}
          className="flex items-center justify-center bg-zinc-100 text-xs text-zinc-400 dark:bg-zinc-800"
        >
          Advertisement
        </div>
      );
    }
    if (isAdNetworkConfigured() && consent === "granted") {
      return renderAd(placement);
    }
    return null;
  })();

  return (
    <div
      ref={containerRef}
      data-ad-placement={placement}
      aria-hidden={adContent === null ? true : undefined}
      style={{ minHeight: reservedHeight }}
      className="my-6 flex w-full items-center justify-center overflow-hidden rounded-md border border-dashed border-zinc-200 bg-zinc-50/60 text-xs text-zinc-400 dark:border-zinc-800 dark:bg-zinc-900/40"
    >
      {adContent}
    </div>
  );
}
