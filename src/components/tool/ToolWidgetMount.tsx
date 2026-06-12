"use client";

interface ToolWidgetMountProps {
  /** The owning tool's slug; used later to lazy-load the right converter. */
  slug: string;
  /** Display name of the tool, e.g. "HEIC to JPG Converter". */
  toolName: string;
}

/**
 * Client island that hosts the conversion UI.
 *
 * This is the ONLY interactive client component on a tool page — everything
 * else is server-rendered so crawlers get full static HTML. For now it renders
 * a styled dropzone placeholder; the real validate → Web Worker → convert →
 * download widget replaces this body in a later step (the surrounding page,
 * SEO, and ad layout do not change).
 */
export function ToolWidgetMount({ slug, toolName }: ToolWidgetMountProps) {
  return (
    <div data-tool-slug={slug} className="not-prose">
      <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50 p-8 text-center dark:border-zinc-700 dark:bg-zinc-900/50">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-10 w-10 text-zinc-400"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 16.5V3m0 0L7.5 7.5M12 3l4.5 4.5M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5"
          />
        </svg>
        <p className="text-lg font-medium text-zinc-700 dark:text-zinc-200">
          Drag &amp; drop your file
        </p>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          or click to browse your device
        </p>
      </div>
      <p className="mt-3 text-center text-sm text-zinc-500 dark:text-zinc-400">
        {toolName} runs entirely in your browser — files never leave your device.
      </p>
    </div>
  );
}
