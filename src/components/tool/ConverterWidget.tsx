"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ToolConfig } from "@/lib/tools/types";
import type { ConversionResult } from "@/lib/tools/converters/types";
import {
  type ConvertManyResult,
  type ConvertProgress,
  convertMany,
  triggerDownload,
} from "@/lib/convert/engine";
import { AdSlot } from "@/components/ads/AdSlot";

type Status = "idle" | "converting" | "done";

interface ResultView extends ConversionResult {
  /** Object URL for an inline preview when the output is an image. */
  previewUrl?: string;
}

/**
 * The reusable, client-side conversion widget. Generic over any tool: it reads
 * accepted types, output formats, and quality control from the config, runs the
 * shared engine, and offers per-file + ZIP downloads. Files are processed
 * entirely in the browser — nothing is ever uploaded.
 */
export function ConverterWidget({
  config,
  resultAdHeight,
}: {
  config: ToolConfig;
  /** When set, an in-result ad slot is shown after a successful conversion. */
  resultAdHeight?: number;
}) {
  const { input, output } = config;
  const allowMultiple = input.maxBatchFiles > 1;

  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<string>(output.defaultFormat);
  const [quality, setQuality] = useState<number>(0.92);
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState<ConvertProgress | null>(null);
  const [outcome, setOutcome] = useState<ConvertManyResult | null>(null);
  const [results, setResults] = useState<ResultView[]>([]);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Build/cleanup object URLs for image previews whenever results change.
  useEffect(() => {
    const views: ResultView[] = (outcome?.results ?? []).map((result) => ({
      ...result,
      previewUrl: result.outputMimeType.startsWith("image/")
        ? URL.createObjectURL(result.blob)
        : undefined,
    }));
    setResults(views);
    return () => {
      for (const view of views) {
        if (view.previewUrl) {
          URL.revokeObjectURL(view.previewUrl);
        }
      }
    };
  }, [outcome]);

  const acceptAttr = [...input.acceptedExtensions, ...input.acceptedMimeTypes].join(",");

  const addFiles = useCallback(
    (incoming: FileList | null) => {
      if (!incoming || incoming.length === 0) {
        return;
      }
      const picked = Array.from(incoming);
      setBatchError(null);
      setOutcome(null);
      setStatus("idle");
      setFiles(allowMultiple ? picked.slice(0, input.maxBatchFiles) : picked.slice(0, 1));
    },
    [allowMultiple, input.maxBatchFiles],
  );

  const handleDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setIsDragging(false);
      addFiles(event.dataTransfer.files);
    },
    [addFiles],
  );

  const removeFile = useCallback((index: number) => {
    setFiles((current) => current.filter((_, i) => i !== index));
    setOutcome(null);
    setStatus("idle");
  }, []);

  const handleConvert = useCallback(async () => {
    if (files.length === 0) {
      return;
    }
    setStatus("converting");
    setBatchError(null);
    setProgress({ completed: 0, total: files.length, currentFile: "" });

    const options = {
      outputFormat: format,
      ...(output.qualityControl ? { quality } : {}),
    };

    try {
      const result = await convertMany(config.slug, files, options, setProgress);
      setOutcome(result);
      setStatus("done");
    } catch (error) {
      setBatchError(error instanceof Error ? error.message : String(error));
      setStatus("idle");
    }
  }, [files, format, quality, output.qualityControl, config.slug]);

  const progressPercent =
    progress && progress.total > 0
      ? Math.round((progress.completed / progress.total) * 100)
      : 0;

  return (
    <div className="not-prose">
      {/* Dropzone */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`Select files to convert with the ${config.seo.h1}`}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex min-h-56 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
          isDragging
            ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30"
            : "border-zinc-300 bg-zinc-50 hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900/50"
        }`}
      >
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
          Drag &amp; drop your {allowMultiple ? "files" : "file"} here
        </p>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          or click to browse — accepts {input.acceptedExtensions.join(", ")}
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept={acceptAttr}
          multiple={allowMultiple}
          className="sr-only"
          onChange={(event) => addFiles(event.target.files)}
        />
      </div>

      <p className="mt-3 text-center text-sm text-zinc-500 dark:text-zinc-400">
        Files are processed locally in your browser — they never leave your device.
      </p>

      {/* Selected files */}
      {files.length > 0 && (
        <ul className="mt-6 space-y-2">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800"
            >
              <span className="truncate text-zinc-700 dark:text-zinc-300">{file.name}</span>
              <button
                type="button"
                onClick={() => removeFile(index)}
                className="shrink-0 text-zinc-400 hover:text-red-500"
                aria-label={`Remove ${file.name}`}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Options + convert */}
      {files.length > 0 && (
        <div className="mt-6 flex flex-wrap items-end gap-4">
          {output.formats.length > 1 && (
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-zinc-600 dark:text-zinc-400">Output format</span>
              <select
                value={format}
                onChange={(event) => setFormat(event.target.value)}
                className="rounded-md border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
              >
                {output.formats.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt.toUpperCase()}
                  </option>
                ))}
              </select>
            </label>
          )}

          {output.qualityControl && (
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-zinc-600 dark:text-zinc-400">
                Quality: {Math.round(quality * 100)}%
              </span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={quality}
                onChange={(event) => setQuality(Number(event.target.value))}
                className="w-44"
              />
            </label>
          )}

          <button
            type="button"
            onClick={handleConvert}
            disabled={status === "converting"}
            className="rounded-md bg-indigo-600 px-5 py-2.5 font-medium text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {status === "converting" ? "Converting…" : "Convert"}
          </button>
        </div>
      )}

      {/* Progress */}
      {status === "converting" && progress && (
        <div className="mt-6">
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-indigo-600 transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="mt-2 text-sm text-zinc-500">
            Converting {progress.completed} of {progress.total}…
          </p>
        </div>
      )}

      {/* Batch-level error */}
      {batchError && (
        <p className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {batchError}
        </p>
      )}

      {/* Results */}
      {status === "done" && outcome && (
        <div className="mt-8">
          {outcome.zipBlob && outcome.zipFilename && (
            <button
              type="button"
              onClick={() => triggerDownload(outcome.zipBlob as Blob, outcome.zipFilename as string)}
              className="mb-4 rounded-md bg-emerald-600 px-5 py-2.5 font-medium text-white transition-colors hover:bg-emerald-500"
            >
              Download all ({outcome.results.length}) as ZIP
            </button>
          )}

          <ul className="space-y-3">
            {results.map((result, index) => (
              <li
                key={`${result.outputFilename}-${index}`}
                className="flex items-center gap-4 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"
              >
                {result.previewUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={result.previewUrl}
                    alt={`Preview of ${result.outputFilename}`}
                    className="h-14 w-14 shrink-0 rounded border border-zinc-200 bg-[conic-gradient(#eee_90deg,#fff_90deg_180deg,#eee_180deg_270deg,#fff_270deg)] bg-[length:12px_12px] object-contain dark:border-zinc-700"
                  />
                )}
                <span className="flex-1 truncate text-sm text-zinc-700 dark:text-zinc-300">
                  {result.outputFilename}
                </span>
                <button
                  type="button"
                  onClick={() => triggerDownload(result.blob, result.outputFilename)}
                  className="shrink-0 rounded-md border border-indigo-600 px-3 py-1.5 text-sm font-medium text-indigo-600 transition-colors hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                >
                  Download
                </button>
              </li>
            ))}
          </ul>

          {outcome.errors.length > 0 && (
            <ul className="mt-4 space-y-2">
              {outcome.errors.map((error, index) => (
                <li
                  key={`${error.file}-${index}`}
                  className="rounded-md bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
                >
                  <span className="font-medium">{error.file}:</span> {error.message}
                </li>
              ))}
            </ul>
          )}

          {/* In-result ad: revealed only after a successful conversion — the
              highest-value, least-intrusive moment, below the downloads. */}
          {resultAdHeight !== undefined && outcome.results.length > 0 && (
            <AdSlot placement="in-result" reservedHeight={resultAdHeight} />
          )}
        </div>
      )}
    </div>
  );
}
