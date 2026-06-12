import type { ReactNode } from "react";
import type { AdPlacement } from "@/lib/ads/types";

/**
 * The single ad-network-specific module.
 *
 * Every ad on the site is produced here, so switching networks later
 * (AdSense → Ezoic → Mediavine) is a one-file change — pages and the `AdSlot`
 * component never reference a network directly.
 *
 * For now `renderAd` returns `null`: slots render as empty but fully
 * space-reserved boxes (zero layout shift). Real AdSense wiring — gated on
 * production + consent + a publisher id — is added in Step 6.
 */
export function renderAd(_placement: AdPlacement): ReactNode {
  return null;
}
