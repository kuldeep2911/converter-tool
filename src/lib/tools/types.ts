/**
 * Tool configuration types — the single source of truth for every tool.
 *
 * The plug-in architecture's core promise: a tool is defined ONCE as a
 * `ToolConfig`. The dynamic route, SEO metadata, sitemap entry, JSON-LD, and ad
 * slots are all derived from this object. Adding a tool never requires editing
 * core code — only adding one config (here) plus one conversion module.
 */

/** Broad grouping used for navigation and "related tools" internal linking. */
export type ToolCategory = "image" | "document" | "audio" | "video" | "data";

/**
 * Lifecycle state of a tool.
 * - `live`: fully built, indexable, routable, and present in the sitemap.
 * - `coming-soon`: advertised (e.g. on the homepage) but not routable/indexable.
 * - `beta`: usable but flagged as experimental.
 */
export type ToolStatus = "live" | "coming-soon" | "beta";

/** Hint for how the page template should lay out ad slots for this tool. */
export type AdLayout = "standard" | "wide-result" | "minimal";

/** SEO metadata. Every field maps directly onto a `<head>` tag or JSON-LD. */
export interface ToolSeo {
  /** `<title>` tag. Keep <= 60 chars with the primary keyword near the front. */
  title: string;
  /** `<meta name="description">`. Keep <= 155 chars; a click-driving promise. */
  metaDescription: string;
  /** The single, unique `<h1>` rendered on the page. */
  h1: string;
  /** Target keywords; the first is the primary keyword. At least one required. */
  keywords: string[];
  /** Root-relative canonical path, e.g. "/heic-to-jpg". Must start with "/". */
  canonicalPath: string;
}

/** A single question/answer pair rendered in the FAQ block and FAQPage JSON-LD. */
export interface FaqEntry {
  q: string;
  a: string;
}

/** On-page body content. All of this is unique, indexable text for SEO. */
export interface ToolContent {
  /** 200-400 words of genuine introductory copy rendered below the tool. */
  intro: string;
  /** 3-5 ordered steps, surfaced as a HowTo block + HowTo JSON-LD. */
  howToSteps: string[];
  /** 4-6 FAQ entries, surfaced as a FAQ block + FAQPage JSON-LD. */
  faq: FaqEntry[];
  /** A "what is this format?" explainer (e.g. "What is HEIC?"). */
  formatExplainer: string;
}

/**
 * Input constraints for a tool.
 *
 * NOTE: `maxFileSizeMB` and `maxBatchFiles` are **technical safety caps only**
 * (they stop a browser tab from crashing on absurd inputs). They are NOT
 * monetization gates — the product is free with no usage limits — so set them
 * generously.
 */
export interface ToolInput {
  /** Accepted MIME types, e.g. ["image/heic", "image/heif"]. */
  acceptedMimeTypes: string[];
  /** Accepted file extensions including the dot, e.g. [".heic", ".heif"]. */
  acceptedExtensions: string[];
  /** Generous safety cap on a single file's size in megabytes. */
  maxFileSizeMB: number;
  /** Generous safety cap on the number of files in one batch. */
  maxBatchFiles: number;
}

/** Output options offered by a tool. */
export interface ToolOutput {
  /** Available output formats, e.g. ["jpg", "png"]. */
  formats: string[];
  /** The default selected output format; must be one of `formats`. */
  defaultFormat: string;
  /** Whether the tool exposes a quality slider (e.g. JPG quality). */
  qualityControl: boolean;
}

/** The complete, self-contained definition of a tool. */
export interface ToolConfig {
  /** URL slug, e.g. "heic-to-jpg" -> route "/heic-to-jpg". */
  slug: string;
  category: ToolCategory;
  status: ToolStatus;
  seo: ToolSeo;
  content: ToolContent;
  input: ToolInput;
  output: ToolOutput;
  /** Optional ad-layout hint; defaults to "standard" when omitted. */
  adLayout?: AdLayout;
}
