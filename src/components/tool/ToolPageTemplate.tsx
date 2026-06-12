import Link from "next/link";
import type { AdLayout, ToolConfig } from "@/lib/tools/types";
import { getLiveTools } from "@/lib/tools/registry";
import { AdSlot } from "@/components/ads/AdSlot";
import { ToolWidgetMount } from "@/components/tool/ToolWidgetMount";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildAllToolLd } from "@/lib/seo/structuredData";

/** Human-readable label for a tool category. */
const CATEGORY_LABEL: Record<ToolConfig["category"], string> = {
  image: "Image",
  document: "Document",
  audio: "Audio",
  video: "Video",
  data: "Data",
};

/** Reserved heights (px) for each ad slot a page may render. */
interface AdSlotPlan {
  top?: number;
  inResult?: number;
  below?: number;
  sidebar?: number;
}

/**
 * Which ad slots a page shows, derived from the tool's `adLayout`:
 *  - standard:    top + in-result + below-content + desktop sidebar
 *  - wide-result: emphasize the post-conversion in-result slot + below-content
 *  - minimal:     below-content only
 */
function adSlotPlan(layout: AdLayout = "standard"): AdSlotPlan {
  switch (layout) {
    case "minimal":
      return { below: 280 };
    case "wide-result":
      return { inResult: 300, below: 280 };
    case "standard":
    default:
      return { top: 90, inResult: 250, below: 280, sidebar: 600 };
  }
}

/**
 * Pick related live tools for internal linking: same category first (most
 * relevant for crawlers and users), then any other live tools to fill out the
 * list. Excludes the current tool.
 */
function relatedTools(current: ToolConfig): ToolConfig[] {
  const others = getLiveTools().filter((t) => t.slug !== current.slug);
  const sameCategory = others.filter((t) => t.category === current.category);
  const rest = others.filter((t) => t.category !== current.category);
  return [...sameCategory, ...rest];
}

/**
 * The single page template that renders EVERY tool from its config.
 *
 * It is a server component: all SEO-critical content (H1, body copy, FAQ, JSON-
 * LD) is static HTML. The only client island is `<ToolWidgetMount>`. Ad slots
 * reserve fixed height to protect CLS. Exactly one `<h1>` exists on the page.
 */
export function ToolPageTemplate({ config }: { config: ToolConfig }) {
  const related = relatedTools(config);
  const ldBlocks = buildAllToolLd(config);
  const ads = adSlotPlan(config.adLayout);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:flex lg:gap-8">
      <main className="mx-auto w-full min-w-0 max-w-3xl lg:mx-0 lg:flex-1">
        <article>
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="mb-4 text-sm text-zinc-500">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link href="/" className="hover:text-zinc-800 dark:hover:text-zinc-200">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>{CATEGORY_LABEL[config.category]}</li>
              <li aria-hidden="true">/</li>
              <li className="text-zinc-700 dark:text-zinc-300" aria-current="page">
                {config.seo.h1}
              </li>
            </ol>
          </nav>

          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl dark:text-zinc-50">
            {config.seo.h1}
          </h1>

          {/* Above-the-fold ad — height-capped so it never pushes the tool down */}
          {ads.top !== undefined && (
            <AdSlot placement="top" reservedHeight={ads.top} />
          )}

          {/* The conversion widget (client island). It reveals the in-result ad
              slot after a successful conversion (highest-value moment). */}
          <ToolWidgetMount config={config} resultAdHeight={ads.inResult} />

          {/* Intro / SEO body */}
          <section aria-labelledby="overview-heading" className="mt-8">
            <h2 id="overview-heading" className="sr-only">
              Overview
            </h2>
            <p className="text-base leading-relaxed text-zinc-700 dark:text-zinc-300">
              {config.content.intro}
            </p>
          </section>

          {/* How-to steps */}
          <section aria-labelledby="howto-heading" className="mt-10">
            <h2
              id="howto-heading"
              className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100"
            >
              How to use the {config.seo.h1}
            </h2>
            <ol className="mt-4 list-decimal space-y-2 pl-6 text-zinc-700 dark:text-zinc-300">
              {config.content.howToSteps.map((step, index) => (
                <li key={index} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          </section>

          {/* Format explainer */}
          <section aria-labelledby="format-heading" className="mt-10">
            <h2
              id="format-heading"
              className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100"
            >
              About the formats
            </h2>
            <p className="mt-4 text-base leading-relaxed text-zinc-700 dark:text-zinc-300">
              {config.content.formatExplainer}
            </p>
          </section>

          {/* FAQ */}
          <section aria-labelledby="faq-heading" className="mt-10">
            <h2
              id="faq-heading"
              className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100"
            >
              Frequently asked questions
            </h2>
            <div className="mt-4 divide-y divide-zinc-200 dark:divide-zinc-800">
              {config.content.faq.map((item, index) => (
                <details key={index} className="group py-3">
                  <summary className="cursor-pointer list-none font-medium text-zinc-800 marker:hidden dark:text-zinc-200">
                    {item.q}
                  </summary>
                  <p className="mt-2 text-zinc-600 dark:text-zinc-400">{item.a}</p>
                </details>
              ))}
            </div>
          </section>

          {/* Below-content ad (lazy — below the fold) */}
          {ads.below !== undefined && (
            <AdSlot placement="below-content" reservedHeight={ads.below} lazy />
          )}

          {/* Related tools — internal linking */}
          {related.length > 0 && (
            <section aria-labelledby="related-heading" className="mt-10">
              <h2
                id="related-heading"
                className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100"
              >
                Related tools
              </h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {related.map((tool) => (
                  <li key={tool.slug}>
                    <Link
                      href={tool.seo.canonicalPath}
                      className="block rounded-lg border border-zinc-200 p-4 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
                    >
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {tool.seo.h1}
                      </span>
                      <span className="mt-1 block text-sm text-zinc-500 dark:text-zinc-400">
                        {tool.seo.metaDescription}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>

        {/* Structured data: SoftwareApplication + BreadcrumbList + HowTo + FAQPage */}
        {ldBlocks.map((data, index) => (
          <JsonLd key={index} data={data} />
        ))}
      </main>

      {/* Desktop-only sticky sidebar ad */}
      {ads.sidebar !== undefined && (
        <aside className="hidden lg:block lg:w-[300px] lg:shrink-0">
          <div className="sticky top-8">
            <AdSlot placement="sidebar" reservedHeight={ads.sidebar} lazy />
          </div>
        </aside>
      )}
    </div>
  );
}
