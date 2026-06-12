import type { JsonLdObject } from "@/lib/seo/structuredData";

/**
 * Renders a JSON-LD structured-data block.
 *
 * This is a server component (no "use client"): the markup is baked into the
 * static HTML so crawlers see it without executing JavaScript.
 *
 * The serialized JSON is injected via `dangerouslySetInnerHTML` — which is safe
 * here because the data originates from our own typed `ToolConfig`, not user
 * input. As defense-in-depth we still escape `<` so a value can never terminate
 * the surrounding `</script>` tag.
 */
export function JsonLd({ data }: { data: JsonLdObject }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
