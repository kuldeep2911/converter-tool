import type { ToolConfig } from "@/lib/tools/types";

/**
 * HEIC to JPG converter.
 * Primary keyword: "heic to jpg converter no upload".
 * Decoding is handled by libheif (via the `heic-to` package) loaded lazily in a
 * later step; this config drives the page, SEO, sitemap, and ad layout.
 */
export const heicToJpgConfig: ToolConfig = {
  slug: "heic-to-jpg",
  category: "image",
  status: "live",
  seo: {
    title: "HEIC to JPG Converter – Free & No Upload",
    metaDescription:
      "Convert HEIC to JPG free in your browser. No upload, no signup — your iPhone photos never leave your device. Batch convert HEIC to JPG instantly.",
    h1: "HEIC to JPG Converter",
    keywords: [
      "heic to jpg converter no upload",
      "convert heic to jpg free",
      "heic to jpg without uploading",
      "batch heic to jpg",
      "heic to jpg online",
    ],
    canonicalPath: "/heic-to-jpg",
  },
  content: {
    intro:
      "Need to turn an iPhone HEIC photo into a JPG that opens anywhere? This free HEIC to JPG converter does it instantly, right inside your browser. Because every conversion runs on your own device, your photos are never uploaded to a server — there is no waiting on slow uploads, no sign-up, no email, and no risk of a private picture sitting on someone else's cloud. You simply drop your files in, and the converted JPGs appear ready to download in seconds. " +
      "Apple's iPhones and iPads save photos in the HEIC format to keep file sizes small, but that convenience turns into a headache the moment you try to share, print, or upload those images. Many websites, older Windows PCs, email clients, and photo editors still cannot open a .heic file at all. Converting to JPG fixes this once and for all: JPG is the most widely supported image format on the planet, so a converted photo will open on virtually any phone, computer, browser, or app without extra software. " +
      "This tool handles single photos or whole batches — convert dozens of HEIC files at once and download them together as a ZIP. You can choose JPG or PNG output and fine-tune JPG quality to balance sharpness against file size. The heavy decoding engine only loads after you pick a file, so the page itself stays fast and lightweight. Everything happens locally using WebAssembly, which means it works even if your internet drops mid-task. If you have a folder of iPhone pictures that simply will not open where you need them, this is the quickest, most private way to fix that.",
    howToSteps: [
      "Drag your .heic or .heif photos into the box above, or click to browse and select them from your device.",
      "Choose JPG as the output format and, if you like, adjust the quality slider to balance image sharpness against file size.",
      "Click Convert — the files are decoded locally in your browser, so nothing is uploaded.",
      "Download each JPG individually, or grab them all at once as a single ZIP file.",
    ],
    faq: [
      {
        q: "Are my photos uploaded to a server?",
        a: "No. Every conversion happens entirely inside your browser using on-device WebAssembly. Your HEIC files never leave your computer or phone, which is why this tool is both private and fast.",
      },
      {
        q: "Is this HEIC to JPG converter really free?",
        a: "Yes, completely free with no limits, no sign-up, and no watermark. The site is supported by display advertising, not by charging for conversions.",
      },
      {
        q: "Can I convert many HEIC files at once?",
        a: "Yes — up to 300 photos in a single batch. They are decoded in parallel across multiple CPU cores for speed, and you can download all of them together as one ZIP archive.",
      },
      {
        q: "Will I lose image quality converting HEIC to JPG?",
        a: "JPG is a lossy format, but at high quality settings the difference is invisible for everyday use. You can use the quality slider to keep more detail, or choose PNG for a lossless result.",
      },
      {
        q: "Why won't my iPhone HEIC photos open on Windows?",
        a: "Older versions of Windows and many apps lack a built-in HEIC decoder. Converting to JPG produces a universally supported file that opens everywhere without installing extra software.",
      },
      {
        q: "Does this work offline?",
        a: "After the page has loaded once, the conversion itself runs locally, so it keeps working even if your connection drops mid-task.",
      },
    ],
    formatExplainer:
      "HEIC (High Efficiency Image Container) is the format Apple devices use by default to store photos. Built on the HEVC/H.265 codec, it packs the same visual quality into roughly half the file size of a JPG, which saves storage on your iPhone. The trade-off is compatibility: outside Apple's ecosystem, many browsers, operating systems, and apps still cannot read HEIC. JPG (JPEG), by contrast, has been the universal standard for digital photos for decades and opens on essentially any device, which is why converting HEIC to JPG is the simplest way to make iPhone photos work everywhere.",
  },
  input: {
    acceptedMimeTypes: ["image/heic", "image/heif"],
    acceptedExtensions: [".heic", ".heif"],
    maxFileSizeMB: 200,
    maxBatchFiles: 300,
  },
  output: {
    formats: ["jpg", "png"],
    defaultFormat: "jpg",
    qualityControl: true,
  },
  adLayout: "standard",
};
