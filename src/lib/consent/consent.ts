/**
 * Consent state + Google Consent Mode v2 helpers.
 *
 * The product serves only display ads, which require consent for personalized
 * ad/analytics storage in the EU/UK/California. We default ALL consent signals
 * to "denied" (Consent Mode default) and only flip them to "granted" after the
 * user accepts. The choice is stored in a first-party cookie so it persists and
 * so returning visitors are not re-prompted.
 */

export type ConsentValue = "granted" | "denied";

/** First-party cookie that remembers the user's choice. */
export const CONSENT_COOKIE = "ch_consent";

/** One year, in seconds. */
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 365;

/** Window event the footer's "Manage cookies" link dispatches to reopen the banner. */
export const OPEN_CONSENT_EVENT = "ch:open-consent";

/** Window event dispatched (with the new ConsentValue as detail) when the choice changes. */
export const CONSENT_CHANGED_EVENT = "ch:consent-changed";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Inline snippet injected (with the CSP nonce) before any ad/analytics script.
 * Sets the Consent Mode default to "denied", then immediately upgrades to
 * "granted" if a prior acceptance cookie exists — so consented returning users
 * are not throttled while the banner code hydrates.
 */
export const CONSENT_DEFAULT_SNIPPET = `
window.dataLayer=window.dataLayer||[];
function gtag(){dataLayer.push(arguments);}
window.gtag=window.gtag||gtag;
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});
try{var m=document.cookie.match(/(?:^|; )${CONSENT_COOKIE}=([^;]+)/);if(m&&decodeURIComponent(m[1])==='granted'){gtag('consent','update',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'});}}catch(e){}
`.trim();

/** Read the stored consent choice (client-only). */
export function readConsentCookie(): ConsentValue | null {
  if (typeof document === "undefined") {
    return null;
  }
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${CONSENT_COOKIE}=([^;]+)`),
  );
  if (!match || !match[1]) {
    return null;
  }
  const value = decodeURIComponent(match[1]);
  return value === "granted" || value === "denied" ? value : null;
}

/** Persist the consent choice in a first-party cookie (client-only). */
export function writeConsentCookie(value: ConsentValue): void {
  if (typeof document === "undefined") {
    return;
  }
  document.cookie = `${CONSENT_COOKIE}=${value}; path=/; max-age=${CONSENT_MAX_AGE}; SameSite=Lax`;
}

/** Push a Consent Mode update reflecting the user's choice (client-only). */
export function updateConsentMode(value: ConsentValue): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") {
    return;
  }
  window.gtag("consent", "update", {
    ad_storage: value,
    ad_user_data: value,
    ad_personalization: value,
    analytics_storage: value,
  });
}
