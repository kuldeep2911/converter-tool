"use client";

import { useEffect } from "react";

/**
 * Route-level error boundary. Catches unexpected runtime errors in any page and
 * shows a recoverable fallback instead of a blank screen. The header/footer from
 * the root layout remain in place.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface for diagnostics (and future Sentry/monitoring hook-up).
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-24 text-center">
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
        Something went wrong
      </h1>
      <p className="mt-3 text-zinc-600 dark:text-zinc-300">
        An unexpected error occurred. Your files were never uploaded — they stay
        safe on your device. Please try again.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded-md bg-indigo-600 px-5 py-2.5 font-medium text-white transition-colors hover:bg-indigo-500"
      >
        Try again
      </button>
    </main>
  );
}
