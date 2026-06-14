import type { ToolConfig } from "@/lib/tools/types";

/**
 * SVG to PNG converter.
 * Primary keyword: "svg to png converter transparent background".
 * Rendering uses the native Canvas API (no heavy WASM); SVG input is sanitized
 * with DOMPurify before rendering in a later step.
 */
export const svgToPngConfig: ToolConfig = {
  slug: "svg-to-png",
  category: "image",
  status: "live",
  seo: {
    title: "SVG to PNG Converter – Transparent Background",
    metaDescription:
      "Convert SVG to PNG free with a transparent background. Set custom width, height and scale (1x/2x/4x). Runs in your browser — no upload, no signup.",
    h1: "SVG to PNG Converter",
    keywords: [
      "svg to png converter transparent background",
      "svg to png converter",
      "convert svg to png free",
      "svg to png high resolution",
      "svg to png online no upload",
    ],
    canonicalPath: "/svg-to-png",
  },
  content: {
    intro:
      "Turn any SVG into a crisp PNG in seconds with this free converter that runs entirely in your browser. SVG is perfect for design work, but the moment you need to drop a logo into a slide deck, attach an icon to an email, upload artwork to a marketplace, or use it somewhere that simply does not accept vector files, you need a PNG. This tool bridges that gap without uploading anything: your file is read and rendered locally, so your designs stay private and the result is ready to download almost instantly. " +
      "The standout feature is true transparent-background support. Because PNG handles an alpha channel, an SVG with no background colour stays transparent after conversion — no ugly white box behind your logo or icon. If you do want a solid backdrop you can choose one, but by default transparency is preserved exactly as it appears in the original vector. " +
      "Quality is the other big win. Because SVG is resolution-independent, you can export your PNG at any size you like without the blurriness you would get from upscaling a normal image. Set a custom width and height, or pick a scale multiplier of 1x, 2x, or 4x to produce razor-sharp graphics for high-density Retina screens, large print layouts, or app store assets. " +
      "Everything happens client-side using the browser's native Canvas engine, so there is no waiting on a server, no account to create, and no file-size paywall. Uploaded SVGs are sanitized before rendering, removing any embedded scripts so a malicious file cannot run code on your machine. Whether you are a designer exporting icons, a developer preparing assets, or just someone who was handed an .svg they cannot open, this is the fast, safe way to get the PNG you need.",
    howToSteps: [
      "Drag your .svg file into the box above, or click to browse and select it from your device.",
      "Set the output width and height, or choose a scale multiplier (1x, 2x, or 4x) for a higher-resolution PNG.",
      "Leave the background transparent, or pick a solid colour if you prefer a filled backdrop.",
      "Click Convert to render the SVG locally on a canvas, then download your finished PNG.",
    ],
    faq: [
      {
        q: "Does the PNG keep a transparent background?",
        a: "Yes. If your SVG has no background fill, the exported PNG preserves full transparency through its alpha channel, so there is no white box behind your graphic.",
      },
      {
        q: "Can I export the PNG at a higher resolution?",
        a: "Absolutely. Because SVG is vector-based, you can scale up to 2x or 4x — or set any custom width and height — and the PNG stays perfectly sharp with no pixelation.",
      },
      {
        q: "Is my SVG uploaded anywhere?",
        a: "No. The file is read and rendered entirely in your browser using the Canvas API. Nothing is sent to a server, so your artwork stays private.",
      },
      {
        q: "Is it safe to convert an SVG I downloaded?",
        a: "Yes. SVGs can contain embedded scripts, so this tool sanitizes the file before rendering, stripping anything that could execute code on your device.",
      },
      {
        q: "Is the SVG to PNG converter free?",
        a: "Completely free, with no limits, no watermark, and no account required. The site is funded by display advertising rather than usage fees.",
      },
    ],
    formatExplainer:
      "SVG (Scalable Vector Graphics) describes an image with mathematical paths and shapes rather than a grid of pixels, so it can scale to any size without ever losing sharpness — ideal for logos, icons, and illustrations. The downside is that many platforms, office tools, and image viewers do not accept SVG files. PNG (Portable Network Graphics) is a pixel-based, lossless format with full alpha transparency that is supported almost everywhere. Converting SVG to PNG rasterizes your vector at a chosen resolution, giving you a universally compatible image while keeping the clean edges and transparency of the original.",
  },
  input: {
    acceptedMimeTypes: ["image/svg+xml"],
    acceptedExtensions: [".svg"],
    maxFileSizeMB: 50,
    maxBatchFiles: 300,
  },
  output: {
    formats: ["png"],
    defaultFormat: "png",
    qualityControl: false,
  },
  adLayout: "standard",
};
