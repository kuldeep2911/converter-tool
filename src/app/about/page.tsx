import type { Metadata } from "next";
import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description:
    "About ConverterHub — fast, free, privacy-first file converters that run entirely in your browser. No uploads, no sign-up, no limits.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <article className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          About {SITE_NAME}
        </h1>

        <p>
          {SITE_NAME} is a growing collection of free file-conversion tools that
          run entirely in your web browser. Most online converters upload your
          files to a server, process them there, and send them back. We do the
          opposite: the conversion runs on your own device using modern browser
          technology (WebAssembly, the Canvas API, and Mozilla&apos;s pdf.js).
          Your files never leave your computer or phone.
        </p>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Why local conversion matters</h2>
          <p>
            Processing files locally is faster (there is no upload or download
            round-trip), more private (we physically cannot see your documents or
            photos), and more reliable (once a tool has loaded, it keeps working
            even if your connection drops). It also means we can offer every tool
            completely free, with no accounts, no usage limits, and no paywalls.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">How we keep it free</h2>
          <p>
            The site is supported by unobtrusive display advertising. We design ad
            placements so they never get in the way of the tool or slow the page
            down, and we give you full control over advertising cookies through
            our consent banner. That is the entire business model — no premium
            tiers, no upsells.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">What&apos;s next</h2>
          <p>
            We add new converters regularly, focusing on the formats people
            genuinely struggle to convert without uploading sensitive files. If
            there is a tool you would like to see, let us know on our{" "}
            <Link href="/contact" className="underline">contact page</Link>.
          </p>
        </section>
      </article>
    </main>
  );
}
