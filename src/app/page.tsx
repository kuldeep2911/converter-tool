import type { Metadata } from "next";
import Link from "next/link";
import { TOOL_REGISTRY, getLiveTools } from "@/lib/tools/registry";
import type { ToolCategory, ToolConfig } from "@/lib/tools/types";
import { AdSlot } from "@/components/ads/AdSlot";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildItemListLd, buildWebSiteLd } from "@/lib/seo/structuredData";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Free Browser-Based File Converters",
  description:
    "Free file converters that run entirely in your browser — your files never leave your device. No uploads, no sign-up, no limits. HEIC to JPG, SVG to PNG, PDF to PNG and more.",
  alternates: { canonical: "/" },
};

/** Simple category glyph for tool cards. */
function CategoryIcon({ category }: { category: ToolCategory }) {
  const path =
    category === "document"
      ? "M7 3h7l5 5v13a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1zm7 1.5V8h3.5"
      : "M4 5h16v14H4z M8 13l2.5-3 2 2.5L15.5 9l3 4"; // image
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-6 w-6 text-indigo-600 dark:text-indigo-400"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}

function ToolCard({ tool }: { tool: ToolConfig }) {
  const isLive = tool.status === "live";

  const inner = (
    <>
      <div className="flex items-center gap-3">
        <CategoryIcon category={tool.category} />
        <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
          {tool.seo.h1}
        </h3>
        {!isLive && (
          <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
            Coming soon
          </span>
        )}
      </div>
      <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
        {tool.seo.metaDescription}
      </p>
    </>
  );

  if (isLive) {
    return (
      <Link
        href={tool.seo.canonicalPath}
        className="block rounded-xl border border-zinc-200 p-5 transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-zinc-800 dark:hover:border-indigo-800 dark:hover:bg-indigo-950/20"
      >
        {inner}
      </Link>
    );
  }

  return (
    <div
      aria-disabled="true"
      className="block cursor-not-allowed rounded-xl border border-dashed border-zinc-200 p-5 opacity-70 dark:border-zinc-800"
    >
      {inner}
    </div>
  );
}

const HOME_FAQ = [
  {
    q: "Are my files uploaded anywhere?",
    a: "No. Every conversion runs entirely inside your browser using WebAssembly and the Canvas API. Your files never leave your device — there is no upload, and no server ever sees them.",
  },
  {
    q: "Is ConverterHub really free?",
    a: "Yes. Every tool is free with no limits, no sign-up, and no watermarks. The site is supported by unobtrusive display advertising.",
  },
  {
    q: "Do I need to install anything?",
    a: "No. Everything runs in your web browser on desktop and mobile. There is nothing to download or install.",
  },
  {
    q: "Why is browser-based conversion better?",
    a: "It is faster (no upload/download round-trip), more private (we physically cannot see your files), and it keeps working even if your connection drops once the page has loaded.",
  },
];

export default function HomePage() {
  const liveTools = getLiveTools();

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
      {/* Hero */}
      <section className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl dark:text-zinc-50">
          Free file converters that run in your browser
        </h1>
        <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-300">
          Your files never leave your device. No uploads, no sign-up, no limits —
          every conversion happens locally, right here in your browser.
        </p>
      </section>

      {/* Tool grid */}
      <section aria-labelledby="tools-heading" className="mt-12">
        <h2 id="tools-heading" className="sr-only">
          Tools
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOL_REGISTRY.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      {/* SEO body */}
      <section aria-labelledby="why-heading" className="mx-auto mt-16 max-w-3xl">
        <h2
          id="why-heading"
          className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100"
        >
          Private, instant file conversion — no upload required
        </h2>
        <p className="mt-4 leading-relaxed text-zinc-700 dark:text-zinc-300">
          Most online converters upload your files to a server, convert them
          there, and send them back. {SITE_NAME} works the opposite way: the
          conversion runs on your own device using modern browser technology, so
          your photos, documents, and graphics never leave your computer or phone.
          That makes it faster, genuinely private, and free to offer with no
          accounts and no usage limits. Pick a tool above, drop in a file, and get
          your result in seconds.
        </p>
      </section>

      {/* FAQ */}
      <section aria-labelledby="home-faq-heading" className="mx-auto mt-12 max-w-3xl">
        <h2
          id="home-faq-heading"
          className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100"
        >
          Frequently asked questions
        </h2>
        <div className="mt-4 divide-y divide-zinc-200 dark:divide-zinc-800">
          {HOME_FAQ.map((item, index) => (
            <details key={index} className="py-3">
              <summary className="cursor-pointer list-none font-medium text-zinc-800 marker:hidden dark:text-zinc-200">
                {item.q}
              </summary>
              <p className="mt-2 text-zinc-600 dark:text-zinc-400">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Below-the-fold ad */}
      <div className="mx-auto mt-12 max-w-3xl">
        <AdSlot placement="below-content" reservedHeight={280} lazy />
      </div>

      <JsonLd data={buildWebSiteLd()} />
      <JsonLd data={buildItemListLd(liveTools)} />
    </main>
  );
}
