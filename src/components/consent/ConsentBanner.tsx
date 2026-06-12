"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  type ConsentValue,
  CONSENT_CHANGED_EVENT,
  OPEN_CONSENT_EVENT,
  readConsentCookie,
  updateConsentMode,
  writeConsentCookie,
} from "@/lib/consent/consent";

/**
 * Privacy-friendly consent banner with Google Consent Mode.
 *
 * Shows on first visit (no stored choice) and whenever the footer's "Manage
 * cookies" link dispatches `OPEN_CONSENT_EVENT`. Accepting/rejecting writes a
 * first-party cookie and pushes a Consent Mode update. Until the user accepts,
 * ad/analytics storage stays "denied" (the default set in the head snippet), so
 * no third-party CMP is needed for launch.
 */
export function ConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Decide visibility after mount to avoid a hydration mismatch.
    if (readConsentCookie() === null) {
      setVisible(true);
    }
    const reopen = () => setVisible(true);
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
  }, []);

  const choose = (value: ConsentValue) => {
    writeConsentCookie(value);
    updateConsentMode(value);
    // Notify ad slots / the ad-network loader so they react immediately.
    window.dispatchEvent(
      new CustomEvent<ConsentValue>(CONSENT_CHANGED_EVENT, { detail: value }),
    );
    setVisible(false);
  };

  if (!visible) {
    return null;
  }

  return (
    <div
      data-testid="consent-banner"
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-zinc-200 bg-white/95 p-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95"
    >
      <div className="mx-auto flex max-w-5xl flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          We use cookies for display advertising and anonymous analytics. Your
          files are always converted locally and never uploaded. See our{" "}
          <Link href="/cookie-policy" className="underline hover:text-zinc-900 dark:hover:text-zinc-100">
            Cookie Policy
          </Link>
          .
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => choose("denied")}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Reject non-essential
          </button>
          <button
            type="button"
            onClick={() => choose("granted")}
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
