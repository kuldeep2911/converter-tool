"use client";

import { useEffect, type ReactNode } from "react";
import Script from "next/script";
import { useConsent } from "@/components/consent/useConsent";
import type { AdPlacement } from "@/lib/ads/types";

/**
 * THE single ad-network-specific file (Google AdSense).
 *
 * Everything that knows the word "AdSense" lives here. Switching networks later
 * (Ezoic / Mediavine / AdThrive) means rewriting only this file — `AdSlot`, the
 * page template, and the layout never reference a network directly.
 *
 * Safety rails baked in here:
 *  - Ads are configured ONLY in production with a publisher id set
 *    (`isAdNetworkConfigured`). Dev/staging show empty reserved boxes.
 *  - The loader script is non-blocking (`next/script` `afterInteractive`) and
 *    carries the CSP nonce.
 *  - Consent is enforced by `AdSlot` (which only calls `renderAd` after the user
 *    grants consent) and by `AdNetworkScript` (which won't load without consent).
 */

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/** AdSense publisher id, e.g. "ca-pub-XXXXXXXXXXXXXXXX" (production only). */
const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;

/**
 * Per-placement AdSense ad-unit slot ids. Filled from env after AdSense approval
 * (one slot per placement created in the AdSense dashboard). When unset, the
 * unit renders responsively without a fixed slot id.
 */
const SLOT_IDS: Partial<Record<AdPlacement, string | undefined>> = {
  top: process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOP,
  "in-result": process.env.NEXT_PUBLIC_ADSENSE_SLOT_IN_RESULT,
  "below-content": process.env.NEXT_PUBLIC_ADSENSE_SLOT_BELOW,
  sidebar: process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR,
};

/**
 * Whether the ad network is configured to serve. True only in production with a
 * publisher id present — so previews/staging never serve real ads (which would
 * risk invalid-traffic flags).
 */
export function isAdNetworkConfigured(): boolean {
  return process.env.NODE_ENV === "production" && Boolean(ADSENSE_CLIENT);
}

/** The AdSense `<ins>` unit; pushes itself to adsbygoogle once mounted. */
function AdUnit({ placement }: { placement: AdPlacement }) {
  useEffect(() => {
    try {
      (window.adsbygoogle = window.adsbygoogle ?? []).push({});
    } catch {
      // adsbygoogle not ready yet; it will retry on its own queue.
    }
  }, []);

  return (
    <ins
      className="adsbygoogle"
      style={{ display: "block", width: "100%", height: "100%" }}
      data-ad-client={ADSENSE_CLIENT}
      data-ad-slot={SLOT_IDS[placement]}
      data-ad-format="auto"
      data-full-width-responsive="true"
    />
  );
}

/**
 * The ad markup for a placement, or `null` when ads aren't configured. `AdSlot`
 * is responsible for the reserved-space box and for only calling this after
 * consent — so this returns either a real unit or nothing.
 */
export function renderAd(placement: AdPlacement): ReactNode {
  if (!isAdNetworkConfigured()) {
    return null;
  }
  return <AdUnit placement={placement} />;
}

/**
 * Loads the AdSense library exactly once, non-blocking, with the CSP nonce —
 * but only in production, with a publisher id, AND after the user consents.
 * Rendered once from the root layout.
 */
export function AdNetworkScript({ nonce }: { nonce?: string }) {
  const consent = useConsent();
  if (!isAdNetworkConfigured() || consent !== "granted") {
    return null;
  }
  return (
    <Script
      id="adsbygoogle-loader"
      strategy="afterInteractive"
      nonce={nonce}
      crossOrigin="anonymous"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
    />
  );
}
