import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description:
    "The cookies ConverterHub uses: a first-party consent cookie, plus optional Google advertising and analytics cookies you control via the consent banner.",
  alternates: { canonical: "/cookie-policy" },
};

export default function CookiePolicyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <article className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Cookie Policy
        </h1>
        <p className="text-sm text-zinc-500">Last updated: June 2026</p>

        <p>
          Cookies are small text files stored by your browser. {SITE_NAME} keeps
          its cookie use to the minimum needed to remember your privacy choice
          and to fund the site through advertising. Your converted files are
          never involved — conversions happen locally and are never uploaded.
        </p>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Essential cookie</h2>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              <strong>ch_consent</strong> — a first-party cookie that stores
              whether you accepted or rejected non-essential cookies, so we don&apos;t
              ask you on every visit. It contains only the value
              &quot;granted&quot; or &quot;denied&quot; and lasts up to one year.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Advertising &amp; analytics cookies (optional)</h2>
          <p>
            If you accept, Google AdSense and Google&apos;s measurement tools may
            set cookies to show and measure ads and to gather aggregate analytics.
            These are governed by Google&apos;s policies. Until you accept,
            Google Consent Mode keeps ad and analytics storage set to
            &quot;denied&quot;, and these cookies are not used for personalization.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Managing cookies</h2>
          <p>
            Use the <strong>Manage cookies</strong> link in the footer to reopen
            the consent banner and change your choice at any time. You can also
            block or delete cookies in your browser settings. Every conversion
            tool continues to work fully whether or not you allow cookies.
          </p>
        </section>
      </article>
    </main>
  );
}
