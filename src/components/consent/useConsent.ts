"use client";

import { useEffect, useState } from "react";
import {
  type ConsentValue,
  CONSENT_CHANGED_EVENT,
  readConsentCookie,
} from "@/lib/consent/consent";

/**
 * Reactive consent state for client components (ad slots, the ad-network
 * script loader). Returns the stored choice and re-renders subscribers whenever
 * the user changes it via the consent banner.
 *
 * Returns `null` during the first render (before mount) to avoid a hydration
 * mismatch; consumers treat `null` as "not yet granted".
 */
export function useConsent(): ConsentValue | null {
  const [consent, setConsent] = useState<ConsentValue | null>(null);

  useEffect(() => {
    setConsent(readConsentCookie());
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<ConsentValue>).detail;
      setConsent(detail ?? readConsentCookie());
    };
    window.addEventListener(CONSENT_CHANGED_EVENT, handler);
    return () => window.removeEventListener(CONSENT_CHANGED_EVENT, handler);
  }, []);

  return consent;
}
