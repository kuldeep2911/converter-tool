"use client";

import type { ToolConfig } from "@/lib/tools/types";
import { ConverterWidget } from "@/components/tool/ConverterWidget";

/**
 * Client boundary that hosts the conversion UI on a tool page.
 *
 * This is the only interactive client island the server-rendered template
 * mounts — it forwards the (serializable) config plus the optional in-result ad
 * height to the generic `ConverterWidget`, keeping the page itself static for SEO.
 */
export function ToolWidgetMount({
  config,
  resultAdHeight,
}: {
  config: ToolConfig;
  resultAdHeight?: number;
}) {
  return <ConverterWidget config={config} resultAdHeight={resultAdHeight} />;
}
