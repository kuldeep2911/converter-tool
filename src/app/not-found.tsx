import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

/**
 * Custom 404 — shown for unknown routes and for tools that are not live yet
 * (e.g. "coming soon" tools, which call `notFound()`).
 */
export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
        404
      </p>
      <h1 className="mt-2 text-3xl font-bold text-zinc-900 dark:text-zinc-50">
        Page not found
      </h1>
      <p className="mt-3 text-zinc-600 dark:text-zinc-300">
        The page you&apos;re looking for doesn&apos;t exist or isn&apos;t
        available yet. Browse our free, browser-based converters instead.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-md bg-indigo-600 px-5 py-2.5 font-medium text-white transition-colors hover:bg-indigo-500"
      >
        Back to home
      </Link>
    </main>
  );
}
