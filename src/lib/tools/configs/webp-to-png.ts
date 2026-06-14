import type { ToolConfig } from "@/lib/tools/types";

/**
 * WebP to PNG converter — COMING SOON.
 *
 * Demonstrates the registry's `coming-soon` status: this tool is advertised on
 * the homepage (a disabled card) but is NOT routable, indexable, or in the
 * sitemap until it goes live. Launching it later is the standard one-config +
 * one-converter-module + one-map-line change: flip `status` to `"live"`, add
 * `src/lib/tools/converters/webp-to-png.ts`, and a `CONVERTER_LOADERS` entry.
 */
export const webpToPngConfig: ToolConfig = {
  slug: "webp-to-png",
  category: "image",
  status: "coming-soon",
  seo: {
    title: "WebP to PNG Converter – Free & No Upload",
    metaDescription:
      "Convert WebP to PNG free in your browser. No upload, no signup — your images never leave your device. Keep transparency intact.",
    h1: "WebP to PNG Converter",
    keywords: [
      "webp to png converter",
      "convert webp to png free",
      "webp to png no upload",
      "webp to png transparent",
    ],
    canonicalPath: "/webp-to-png",
  },
  content: {
    intro:
      "Convert WebP images to PNG instantly, right in your browser. WebP is a modern format that keeps files small, but plenty of apps, editors, and websites still expect a PNG. This free converter turns any .webp into a clean PNG without uploading anything — the image is decoded and re-encoded entirely on your own device, so it stays private and the result is ready in a moment. Transparency is preserved, so logos and graphics with see-through areas convert cleanly. Whether you saved an image from the web and found it would not open where you needed it, or you need a universally supported format for a document or upload form, this tool gets you a PNG with no fuss, no account, and no limits.",
    howToSteps: [
      "Drag your .webp image into the box, or click to browse and select it.",
      "The image is decoded locally in your browser — nothing is uploaded.",
      "Click Convert to render it to a PNG, preserving any transparency.",
      "Download your PNG, ready to use anywhere images are accepted.",
    ],
    faq: [
      {
        q: "Is my image uploaded to a server?",
        a: "No. The conversion runs entirely in your browser, so your WebP image never leaves your device.",
      },
      {
        q: "Does it keep transparency?",
        a: "Yes. PNG supports an alpha channel, so transparent areas in your WebP are preserved in the PNG.",
      },
      {
        q: "Is it free?",
        a: "Completely free, with no limits, no watermark, and no sign-up.",
      },
      {
        q: "Why convert WebP to PNG?",
        a: "PNG is supported virtually everywhere, while some older apps and upload forms still reject WebP. PNG is the safe, universal choice.",
      },
    ],
    formatExplainer:
      "WebP is a modern image format from Google that compresses photos and graphics more efficiently than PNG or JPG, which is why it is common on the web. The trade-off is compatibility: some applications and platforms still do not accept WebP. PNG is a lossless, universally supported format with full transparency. Converting WebP to PNG gives you an image that opens everywhere while keeping crisp quality and any transparent areas.",
  },
  input: {
    acceptedMimeTypes: ["image/webp"],
    acceptedExtensions: [".webp"],
    maxFileSizeMB: 100,
    maxBatchFiles: 300,
  },
  output: {
    formats: ["png"],
    defaultFormat: "png",
    qualityControl: false,
  },
  adLayout: "standard",
};
