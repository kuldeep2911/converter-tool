import type { ToolConfig } from "@/lib/tools/types";

/**
 * PDF to PNG converter.
 * Primary keyword: "pdf to png converter free".
 * Rendering uses Mozilla's pdf.js, loaded lazily in a later step; each page is
 * drawn to a canvas and exported as PNG, with multi-page output zipped together.
 */
export const pdfToPngConfig: ToolConfig = {
  slug: "pdf-to-png",
  category: "document",
  status: "live",
  seo: {
    title: "PDF to PNG Converter – Free & No Upload",
    metaDescription:
      "Convert PDF to PNG free in your browser. Export every page as a high-quality PNG at 72, 150 or 300 DPI. No upload, no signup — files stay on your device.",
    h1: "PDF to PNG Converter",
    keywords: [
      "pdf to png converter free",
      "convert pdf to png",
      "pdf to png high resolution",
      "pdf to image no upload",
      "pdf pages to png",
    ],
    canonicalPath: "/pdf-to-png",
  },
  content: {
    intro:
      "Convert a PDF into sharp PNG images for free, directly in your browser, with nothing ever uploaded to a server. Sometimes you do not want a whole document — you want a picture of a page: a single slide to drop into a presentation, a contract page to attach to a chat, a diagram to post online, or a receipt to save to your photos. This tool renders each page of your PDF into a clean PNG image locally on your own device, so it is both completely private and genuinely fast. " +
      "Because the conversion happens client-side, there is no upload wait, no sign-up, no email, and no file ever leaves your computer. That matters a great deal for PDFs, which are often invoices, statements, IDs, or confidential paperwork you would never want sitting on a stranger's cloud server. Here, the document is read into memory, drawn onto a canvas, and exported as PNG — and then it is gone the moment you close the tab. " +
      "You stay in control of quality. Pick a DPI of 72 for quick web-ready images, 150 for a balanced everyday result, or 300 for print-sharp, high-resolution PNGs you can zoom into without blurring. You can convert every page at once or select only the specific pages you need. Multi-page documents are bundled into a single ZIP download so you are not clicking save over and over. " +
      "The pdf.js engine that powers the rendering only loads after you choose a file, keeping the page itself light and quick to open. Whether you are turning a brochure into shareable images, extracting one figure from a report, or archiving pages as pictures, this is the simplest private way to convert PDF to PNG.",
    howToSteps: [
      "Drag your .pdf file into the box above, or click to browse and select it from your device.",
      "Choose a DPI — 72 for web, 150 for everyday use, or 300 for print-quality, high-resolution images.",
      "Convert all pages, or select only the specific page numbers you want as PNGs.",
      "Click Convert; each page is rendered locally to a canvas, then download the PNGs (multiple pages arrive as a ZIP).",
    ],
    faq: [
      {
        q: "Is my PDF uploaded to a server?",
        a: "No. The entire conversion runs inside your browser with Mozilla's pdf.js engine. Your document never leaves your device, which keeps sensitive PDFs private.",
      },
      {
        q: "Can I convert just one page instead of the whole PDF?",
        a: "Yes. You can select specific page numbers to export, or convert every page at once. Multi-page output is delivered as a single ZIP file.",
      },
      {
        q: "What DPI should I choose?",
        a: "Use 72 DPI for quick web images, 150 DPI for a good general-purpose balance, and 300 DPI when you need crisp, high-resolution PNGs suitable for printing or zooming in.",
      },
      {
        q: "Is the PDF to PNG converter free?",
        a: "Yes, it is completely free with no limits, no watermark, and no account. Display advertising supports the site instead of usage charges.",
      },
      {
        q: "Why convert a PDF page to PNG instead of keeping the PDF?",
        a: "A PNG is an ordinary image, so it embeds easily in slides, chats, social posts, and websites that do not accept PDFs — and it always looks the same regardless of the viewer's PDF software.",
      },
      {
        q: "Will scanned or image-heavy PDFs convert correctly?",
        a: "Yes. Each page is rendered exactly as it appears, including scanned images and embedded graphics, at the DPI you select.",
      },
    ],
    formatExplainer:
      "PDF (Portable Document Format) is built to preserve the exact layout of a document — text, fonts, and graphics — so it looks identical on any device, which is why it dominates contracts, invoices, and reports. But a PDF is a document, not an image, so it cannot be dropped straight into a photo gallery, a chat thread, or many web uploaders. PNG (Portable Network Graphics) is a lossless, universally supported image format. Converting PDF to PNG renders each page as a high-quality picture, letting you share, embed, or archive individual pages anywhere an image is accepted.",
  },
  input: {
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxFileSizeMB: 200,
    maxBatchFiles: 50,
  },
  output: {
    formats: ["png"],
    defaultFormat: "png",
    qualityControl: false,
  },
  adLayout: "wide-result",
};
