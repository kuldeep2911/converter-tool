import type { Metadata } from "next";
import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How ConverterHub handles your data: file conversions run locally in your browser and are never uploaded. Learn about the ad and analytics cookies we use.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <article className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Privacy Policy
        </h1>
        <p className="text-sm text-zinc-500">Last updated: June 2026</p>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Your files never leave your device</h2>
          <p>
            {SITE_NAME} is built around a simple promise: every file conversion
            happens entirely inside your own web browser using WebAssembly and
            the Canvas API. We do not have an upload endpoint, we do not receive
            your files, and we never store, transmit, or see their contents. When
            you close the tab, the file and its converted output are gone. This
            is a genuine technical guarantee, not just a policy choice.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Information we do and don&apos;t collect</h2>
          <p>
            We do not require an account, a login, or an email address to use any
            tool. We do not collect names, file contents, or file names on a
            server. We do collect limited, privacy-respecting analytics about page
            visits (such as which tool pages are viewed) to understand what is
            useful and improve the site, and our advertising partner may collect
            data through cookies as described below.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Advertising and cookies</h2>
          <p>
            This site is free and supported entirely by display advertising. We
            work with Google AdSense, which may use cookies and similar
            technologies to serve and measure ads. Where required by law (for
            example in the EU, UK, and California), advertising and analytics
            storage are set to &quot;denied&quot; by default through Google
            Consent Mode, and are only enabled if you accept via our consent
            banner. You can change your choice at any time using the
            &quot;Manage cookies&quot; link in the footer. See our{" "}
            <Link href="/cookie-policy" className="underline">Cookie Policy</Link> for
            details.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Your choices and rights</h2>
          <p>
            You can reject non-essential cookies, browse with an ad blocker, or
            clear cookies at any time without losing access to any tool — every
            converter works the same whether or not you consent to ads. Depending
            on where you live, you may have rights to access or delete personal
            data; because we hold almost none, most requests are satisfied simply
            by clearing your browser cookies.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Contact</h2>
          <p>
            Questions about this policy? Reach us via our{" "}
            <Link href="/contact" className="underline">contact page</Link>.
          </p>
        </section>
      </article>
    </main>
  );
}
