import type { ToolConfig } from "@/lib/tools/types";
import { SITE_NAME, SITE_TAGLINE, absoluteUrl } from "@/lib/site";

/**
 * JSON-LD structured-data builders.
 *
 * Each returns a plain, serializable object that the `<JsonLd>` component emits
 * inside a `<script type="application/ld+json">`. Search engines read these to
 * render rich results (FAQ accordions, How-to steps, app/price info) which lift
 * click-through — a core part of the SEO strategy.
 *
 * All values come from the tool's own `ToolConfig`, so there is no per-tool
 * structured-data code: add a config and the rich data is generated for free.
 */

/** A JSON-LD document is an arbitrary, JSON-serializable object tree. */
export type JsonLdObject = Record<string, unknown>;

/** Maps a tool category to the closest schema.org applicationCategory. */
function applicationCategory(tool: ToolConfig): string {
  switch (tool.category) {
    case "image":
    case "video":
      return "MultimediaApplication";
    case "audio":
      return "MultimediaApplication";
    case "document":
    case "data":
    default:
      return "UtilitiesApplication";
  }
}

/**
 * SoftwareApplication — declares the tool as a free, browser-based web app.
 * `offers.price` is the string "0" because the product is genuinely free.
 */
export function buildSoftwareApplicationLd(tool: ToolConfig): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: tool.seo.h1,
    description: tool.seo.metaDescription,
    url: absoluteUrl(tool.seo.canonicalPath),
    applicationCategory: applicationCategory(tool),
    operatingSystem: "Any",
    browserRequirements: "Requires a modern web browser with JavaScript enabled",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    isAccessibleForFree: true,
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: absoluteUrl("/"),
    },
  };
}

/** FAQPage — one Question/Answer entry per FAQ item in the config. */
export function buildFaqLd(tool: ToolConfig): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: tool.content.faq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}

/** HowTo — ordered steps describing how to use the tool. */
export function buildHowToLd(tool: ToolConfig): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: `How to use the ${tool.seo.h1}`,
    description: tool.seo.metaDescription,
    step: tool.content.howToSteps.map((text, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      text,
    })),
  };
}

/** BreadcrumbList — Home › <Tool>, helping search engines model the hierarchy. */
export function buildBreadcrumbLd(tool: ToolConfig): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: absoluteUrl("/"),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: tool.seo.h1,
        item: absoluteUrl(tool.seo.canonicalPath),
      },
    ],
  };
}

/** Convenience: every structured-data block a tool page should emit. */
export function buildAllToolLd(tool: ToolConfig): JsonLdObject[] {
  return [
    buildSoftwareApplicationLd(tool),
    buildBreadcrumbLd(tool),
    buildHowToLd(tool),
    buildFaqLd(tool),
  ];
}

/** WebSite — identifies the site itself (homepage structured data). */
export function buildWebSiteLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: absoluteUrl("/"),
    description: SITE_TAGLINE,
  };
}

/** ItemList — the catalogue of tools linked from the homepage. */
export function buildItemListLd(tools: ToolConfig[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${SITE_NAME} tools`,
    itemListElement: tools.map((tool, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: tool.seo.h1,
      url: absoluteUrl(tool.seo.canonicalPath),
    })),
  };
}
