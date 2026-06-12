"use client";

import type { ToolConfig } from "@/lib/tools/types";
import { ConverterWidget } from "@/components/tool/ConverterWidget";

/**
 * Client boundary that hosts the conversion UI on a tool page.
 *
 * This is the only interactive client island the server-rendered template
 * mounts — it simply forwards the (serializable) config to the generic
 * `ConverterWidget`, keeping the page itself fully static for SEO.
 */
export function ToolWidgetMount({ config }: { config: ToolConfig }) {
  return <ConverterWidget config={config} />;
}
