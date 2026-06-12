import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllToolSlugs, getToolBySlug } from "@/lib/tools/registry";
import { ToolPageTemplate } from "@/components/tool/ToolPageTemplate";

/**
 * The SINGLE dynamic route that renders every tool from its config.
 *
 * Adding a tool to the registry makes a fully SEO-correct, statically generated
 * page appear here — there is no per-tool page code anywhere in the app.
 */

// Pre-render every live tool at build time; nothing is rendered on demand.
export const dynamic = "force-static";

interface ToolPageParams {
  params: Promise<{ toolSlug: string }>;
}

/** One static path per live tool slug. */
export function generateStaticParams(): Array<{ toolSlug: string }> {
  return getAllToolSlugs().map((toolSlug) => ({ toolSlug }));
}

/** Per-tool SEO metadata derived entirely from the config. */
export async function generateMetadata({
  params,
}: ToolPageParams): Promise<Metadata> {
  const { toolSlug } = await params;
  const tool = getToolBySlug(toolSlug);
  if (!tool) {
    // An empty object lets Next fall back to defaults; the page itself 404s.
    return {};
  }

  return {
    title: tool.seo.title,
    description: tool.seo.metaDescription,
    keywords: tool.seo.keywords,
    alternates: { canonical: tool.seo.canonicalPath },
    openGraph: {
      title: tool.seo.title,
      description: tool.seo.metaDescription,
      url: tool.seo.canonicalPath,
      type: "website",
      siteName: "ConverterHub",
    },
  };
}

export default async function ToolPage({ params }: ToolPageParams) {
  const { toolSlug } = await params;
  const tool = getToolBySlug(toolSlug);
  if (!tool) {
    notFound();
  }
  return <ToolPageTemplate config={tool} />;
}
