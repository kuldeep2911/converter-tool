"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getLiveTools } from "@/lib/tools/registry";
import type { ToolCategory, ToolConfig } from "@/lib/tools/types";
import { SITE_NAME } from "@/lib/site";

const CATEGORY_LABEL: Record<ToolCategory, string> = {
  image: "Image",
  document: "Document",
  audio: "Audio",
  video: "Video",
  data: "Data",
};

/** Group live tools by category, preserving registry order within each group. */
function groupByCategory(tools: ToolConfig[]): [ToolCategory, ToolConfig[]][] {
  const groups = new Map<ToolCategory, ToolConfig[]>();
  for (const tool of tools) {
    const list = groups.get(tool.category) ?? [];
    list.push(tool);
    groups.set(tool.category, list);
  }
  return [...groups.entries()];
}

/**
 * Global site header. Logo/home link + a "Tools" menu generated from the live
 * registry, grouped by category. The menu is a single dropdown that works on
 * both mobile and desktop; it closes on outside-click, Escape, or navigation.
 * Rendered once in the root layout, so every page shares it.
 */
export function Header() {
  const tools = getLiveTools();
  const grouped = groupByCategory(tools);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50"
        >
          {SITE_NAME}
        </Link>

        <nav ref={containerRef} className="relative">
          <button
            type="button"
            aria-expanded={open}
            aria-haspopup="true"
            onClick={() => setOpen((value) => !value)}
            className="flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Tools
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.085l3.71-3.855a.75.75 0 111.08 1.04l-4.25 4.41a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </button>

          {open && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-64 rounded-lg border border-zinc-200 bg-white p-2 shadow-lg dark:border-zinc-800 dark:bg-zinc-900"
            >
              {grouped.map(([category, categoryTools]) => (
                <div key={category} className="px-2 py-1.5">
                  <p className="px-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                    {CATEGORY_LABEL[category]}
                  </p>
                  <ul className="mt-1">
                    {categoryTools.map((tool) => (
                      <li key={tool.slug}>
                        <Link
                          role="menuitem"
                          href={tool.seo.canonicalPath}
                          onClick={() => setOpen(false)}
                          className="block rounded-md px-2 py-1.5 text-sm text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                        >
                          {tool.seo.h1}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
