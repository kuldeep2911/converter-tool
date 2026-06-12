"use client";

import { OPEN_CONSENT_EVENT } from "@/lib/consent/consent";

/**
 * Footer link that re-opens the consent banner so users can change their choice
 * at any time (a requirement for compliant consent management).
 */
export function ManageCookiesButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))}
      className={className}
    >
      Manage cookies
    </button>
  );
}
