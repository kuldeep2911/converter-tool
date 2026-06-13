# ConverterHub

[![CI](https://github.com/kuldeep2911/converter-tool/actions/workflows/ci.yml/badge.svg)](https://github.com/kuldeep2911/converter-tool/actions/workflows/ci.yml)

Free, privacy-first file converters that run **entirely in your browser** — files
never leave your device. There are no uploads, no sign-up, and no limits; the
only revenue is display advertising. Built with Next.js 15 (App Router),
TypeScript (strict), and Tailwind CSS, and hosted on Vercel.

## Tools

| Tool | Route | Engine |
|------|-------|--------|
| HEIC → JPG | `/heic-to-jpg` | libheif WASM (`heic-to/csp`) |
| SVG → PNG | `/svg-to-png` | native Canvas API |
| PDF → PNG | `/pdf-to-png` | Mozilla `pdfjs-dist` |
| WebP → PNG | `/webp-to-png` | _coming soon_ |

## Why it's different

- **Your files never leave your device.** Conversions run client-side via
  WebAssembly / Canvas / pdf.js. There is no upload endpoint — a test
  (`test_no_upload_anywhere`) enforces it.
- **Fast & SEO-first.** Each tool is a crawlable landing page with a unique
  title/meta, single `<h1>`, canonical, 200–400 words of content, and FAQ + HowTo
  + SoftwareApplication + BreadcrumbList JSON-LD.
- **Core Web Vitals as a hard gate.** Heavy libraries lazy-load only on file
  selection; every ad slot reserves fixed space (CLS ≈ 0); Lighthouse budgets run
  in CI with ad slots present.
- **Strict security.** Per-request nonce CSP (no blanket `unsafe-eval`), full
  security headers, SVG sanitized with DOMPurify, and MIME + extension + magic-byte
  validation before processing.

## Architecture: the plug-in tool registry

Adding a tool is **one config object + one converter module + one registry line**.
The dynamic route, SEO metadata, sitemap entry, JSON-LD, and ad slots are all
generated from the config — there is no per-tool page code.

```
src/lib/tools/
  types.ts            ToolConfig contract
  registry.ts         TOOL_REGISTRY + lazy converter import map
  configs/*.ts        one config per tool
  converters/*.ts     one conversion module per tool (dynamically imported)
src/lib/convert/      validation, Web Worker harness, engine (batch + ZIP)
src/app/[toolSlug]/   the single dynamic page that renders every tool
src/lib/ads/          provider-agnostic ad layer (swap network = one file)
src/lib/security/     CSP builder (applied via middleware with a nonce)
```

## Development

```bash
npm install
npm run dev          # http://localhost:3000
```

Quality gates (also run in CI):

```bash
npm run lint
npm run type-check
npm run test         # Vitest unit/integration
npm run build
npm run test:e2e     # Playwright (build first)
npx lhci autorun     # Lighthouse CWV budgets (build with NEXT_PUBLIC_ADS_FILLER=1)
```

## Docs

- [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) — branch model, CI gates, branch protection
- [docs/DEPLOY.md](docs/DEPLOY.md) — Vercel setup (prod = `main`, preview = `develop`)
- [docs/LAUNCH.md](docs/LAUNCH.md) — go-live checklist
- [.env.example](.env.example) — environment variables (ads/analytics are production-only)
