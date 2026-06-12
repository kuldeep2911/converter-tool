"use client";

import { renderAd } from "@/lib/ads/provider";
import type { AdPlacement } from "@/lib/ads/types";

interface AdSlotProps {
  placement: AdPlacement;
  /** Reserved height in pixels. ALWAYS applied so the slot causes zero CLS. */
  reservedHeight: number;
}

/**
 * A provider-agnostic, space-reserving ad container.
 *
 * The wrapper ALWAYS reserves `reservedHeight` via an explicit inline
 * `minHeight`, whether or not an ad eventually fills it — this is the core
 * Cumulative Layout Shift (CLS) protection. The actual ad markup (if any) comes
 * from `renderAd`, the single network-specific entry point.
 *
 * Lazy below-the-fold mounting and live AdSense are layered on in Step 6; the
 * reserved-space contract here never changes.
 */
export function AdSlot({ placement, reservedHeight }: AdSlotProps) {
  const ad = renderAd(placement);

  return (
    <div
      data-ad-placement={placement}
      aria-hidden={ad === null ? true : undefined}
      style={{ minHeight: reservedHeight }}
      className="my-6 flex w-full items-center justify-center overflow-hidden rounded-md border border-dashed border-zinc-200 bg-zinc-50/60 text-xs text-zinc-400 dark:border-zinc-800 dark:bg-zinc-900/40"
    >
      {ad}
    </div>
  );
}
