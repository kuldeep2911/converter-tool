# ConverterHub — BUILD PROMPT: Free Browser-Based Multi-Tool Converter Platform
## Paste these into Claude Code one step at a time. Run verification after each.

---

## CONTEXT FOR CLAUDE CODE (paste this first, every session)

```
You are building ConverterHub, a NEW greenfield project: a free, ads-only,
browser-based file-conversion platform. Every conversion runs ENTIRELY in the
user's browser (WebAssembly / Canvas / pdf.js) — files are NEVER uploaded to a
server. There are no logins, no payments, no usage limits. The only revenue is
display advertising. Traffic comes only from SEO, so every page must be a
statically-generated, fast, crawlable landing page that targets one conversion
keyword.

LAUNCH SCOPE (3 tools, then 1 new tool/week later):
  1. HEIC to JPG   (/heic-to-jpg)   — libheif WASM via the `heic-to` package
  2. SVG to PNG    (/svg-to-png)    — native Canvas API
  3. PDF to PNG    (/pdf-to-png)    — Mozilla pdf.js

NON-NEGOTIABLE ARCHITECTURE RULES:
- PLUG-IN TOOL REGISTRY: adding a tool = ONE config object + ONE conversion
  module. The dynamic route, SEO metadata, sitemap entry, JSON-LD, and ad slots
  are all generated from the config. NEVER hardcode a per-tool page.
- CLIENT-SIDE ONLY conversion. No file ever leaves the browser. No upload route.
- Heavy WASM (e.g. the ~2.7MB HEIC decoder) must LAZY-LOAD only when the user
  selects a file — NEVER in the initial page bundle (protects LCP/SEO).
- Conversion runs in a Web Worker (off the main thread) to protect INP.
- Every ad slot reserves fixed width/height so ads cause ZERO layout shift (CLS).
  Ad scripts load non-blocking (afterInteractive/lazyOnload), never render-block.
- SEO is the business: unique <title>, meta, single <h1>, canonical, 200-400w
  body content, FAQ + HowTo JSON-LD, clean keyword slug, auto sitemap/robots.
- Core Web Vitals are hard gates (LCP<2.5s, INP<200ms, CLS<0.1) and are checked
  in CI WITH ad slots present.
- TypeScript strict. No `any`. No TODO/stub/placeholder. Full types + tests.
- Security: strict CSP (build heic-to WITHOUT unsafe-eval; allow-list ad/
  analytics domains), sanitize uploaded SVGs with DOMPurify, validate MIME +
  extension + magic bytes before processing.

STACK: Next.js 15 (App Router) + TypeScript strict + Tailwind CSS, hosted on
Vercel. Vitest (unit) + Playwright (e2e) + Lighthouse CI. Optional small
Supabase/Postgres ONLY later for an admin CMS — NOT needed for launch.

Before doing anything in a step: read the files you will touch, state your plan,
then act. Run that step's tests/verification and fix until green before stopping.
```

---

# ═══════════════════════════════════════════════════════
# STEP 1 — PROJECT FOUNDATION + TOOL REGISTRY ARCHITECTURE
# ═══════════════════════════════════════════════════════

```
We are building ConverterHub. Scaffold the project and the plug-in tool registry
that every later step depends on. This step ships NO real conversion yet — it
proves the architecture: one config object produces a fully-rendered, SEO-correct
page automatically.

READ FIRST: (new project — nothing to read) but inspect package.json after init.

GOAL: A Next.js 15 App Router + TS strict + Tailwind project where a tool is
defined ONCE as a ToolConfig, and a single dynamic route renders its page, SEO
metadata, JSON-LD, and ad slots from that config.

TASK 1: Initialize the project
- Create a Next.js 15 app (App Router, TypeScript, Tailwind, ESLint, src/ dir,
  app/ router). Enable "strict": true and "noUncheckedIndexedAccess": true in
  tsconfig. Add scripts: dev, build, start, lint, type-check ("tsc --noEmit"),
  test, test:e2e.

TASK 2: Tool config types — src/lib/tools/types.ts
Define and export:
  type ToolCategory = 'image' | 'document' | 'audio' | 'video' | 'data';
  type ToolStatus = 'live' | 'coming-soon' | 'beta';
  interface ToolSeo { title; metaDescription; h1; keywords: string[];
    canonicalPath; }
  interface ToolContent { intro: string; howToSteps: string[];
    faq: {q:string;a:string}[]; formatExplainer: string; }
  interface ToolInput { acceptedMimeTypes: string[]; acceptedExtensions: string[];
    maxFileSizeMB: number; maxBatchFiles: number; }   // generous SAFETY caps only
  interface ToolOutput { formats: string[]; defaultFormat: string;
    qualityControl: boolean; }
  interface ToolConfig { slug; category: ToolCategory; status: ToolStatus;
    seo: ToolSeo; content: ToolContent; input: ToolInput; output: ToolOutput;
    adLayout?: 'standard'|'wide-result'|'minimal'; }

TASK 3: Conversion module contract — src/lib/tools/converters/types.ts
  interface ConversionOptions { outputFormat: string; quality?: number;
    [k: string]: unknown; }
  interface ConversionResult { blob: Blob; outputFilename: string;
    outputMimeType: string; }
  interface ConversionModule { slug: string;
    convert(file: File, options: ConversionOptions): Promise<ConversionResult>; }
A converter module is loaded LAZILY by slug (dynamic import) — never statically
imported into the registry, so heavy WASM stays out of the initial bundle.

TASK 4: The registry — src/lib/tools/registry.ts
- TOOL_REGISTRY: ToolConfig[]  (start with the 3 launch configs; see TASK 5)
- getToolBySlug(slug): only returns status==='live'
- getLiveTools(): all live
- getAllToolSlugs(): for generateStaticParams
- getConverter(slug): Promise<ConversionModule> via a slug->dynamic-import map.
  Each entry is `() => import('./converters/<slug>')`. This is what keeps WASM
  lazy. If a slug has no converter yet, throw a clear error.

TASK 5: The 3 launch configs — src/lib/tools/configs/*.ts
Create heic-to-jpg.ts, svg-to-png.ts, pdf-to-png.ts. Each exports a complete
ToolConfig with REAL SEO copy and 200-400 words of genuine intro content, a
"what is this format" explainer, 3-5 HowTo steps, and 4-6 FAQ entries. Targets:
  - heic-to-jpg : "heic to jpg converter no upload" (+ free/batch/without-uploading)
  - svg-to-png  : "svg to png converter transparent background"
  - pdf-to-png  : "pdf to png converter free"
Status 'live'. Accepted types/extensions correct per format. Generous safety
caps (e.g. 200MB / 50 files).

TASK 6: Tests — src/lib/tools/__tests__/registry.test.ts (Vitest)
- test_every_live_tool_has_complete_seo (title<=60, metaDescription<=155,
  non-empty h1, >=1 keyword, canonicalPath starts with '/')
- test_every_live_tool_has_200_to_400_word_intro
- test_getToolBySlug_returns_only_live
- test_slugs_are_unique_and_url_safe (lowercase, hyphen, no spaces)
- test_getConverter_map_has_entry_for_every_live_slug

After: npm run type-check (zero errors), npm run test (green), npm run build
(succeeds). Do NOT proceed until all three pass.
```

**VERIFICATION:**
```bash
npm run type-check         # zero errors
npm run test               # registry tests PASS
npm run build              # build succeeds, 3 static params detected
node -e "const {getLiveTools}=require('./.next/server/...'); " 2>/dev/null || \
  echo "registry compiles; 3 live tools expected"
```

---

# ═══════════════════════════════════════════════════════
# STEP 2 — DYNAMIC TOOL PAGE TEMPLATE + SEO + SITEMAP
# ═══════════════════════════════════════════════════════

```
We are building ConverterHub. Build the SINGLE dynamic page that renders every
tool from its config, with full SEO. Still no conversion logic — a placeholder
widget area. This proves: add a config -> a complete, crawlable, ranking-ready
page appears with zero per-tool code.

READ FIRST: src/lib/tools/registry.ts, types.ts, and the 3 config files.

GOAL: /<toolSlug> is a statically generated page with correct <title>, meta,
single <h1>, canonical, OpenGraph, JSON-LD (SoftwareApplication + FAQPage +
HowTo + BreadcrumbList), the SEO body content, and reserved ad-slot containers.
sitemap.xml and robots.txt are auto-generated from the registry.

TASK 1: Root layout + metadata base — src/app/layout.tsx
- Set metadataBase to the production URL (from env NEXT_PUBLIC_SITE_URL).
- Title template "%s | ConverterHub". Default description.
- Load fonts with next/font (no layout shift). Global Tailwind styles.

TASK 2: JSON-LD component — src/components/seo/JsonLd.tsx
A server component that renders <script type="application/ld+json">. Add
builders in src/lib/seo/structuredData.ts:
  buildSoftwareApplicationLd(tool)  // offers price "0", priceCurrency, browser
  buildFaqLd(tool)
  buildHowToLd(tool)
  buildBreadcrumbLd(tool)

TASK 3: Dynamic route — src/app/[toolSlug]/page.tsx
- export generateStaticParams from getAllToolSlugs()
- export generateMetadata: pull ToolConfig, set title/description/keywords/
  alternates.canonical/openGraph; return {} (-> 404 handling) if not found.
- default export: getToolBySlug; if missing -> notFound(); else render
  <ToolPageTemplate config={tool} />.
- Force static: export const dynamic = 'force-static'.

TASK 4: Page template — src/components/tool/ToolPageTemplate.tsx (server component)
Layout, all with reserved space to protect CLS:
  Breadcrumb -> H1 (tool.seo.h1) -> [AD SLOT: top, reserved height] ->
  <ToolWidgetMount slug/> (client island; placeholder for now) ->
  [AD SLOT: in-result, reserved] -> intro content -> HowTo steps ->
  formatExplainer -> FAQ (<details>) -> [AD SLOT: below-content] ->
  related-tools internal links (other live tools) -> JsonLd blocks.
Use semantic HTML (article, section, h2 for subsections). Exactly one h1.

TASK 5: Client widget mount — src/components/tool/ToolWidgetMount.tsx
'use client'. For now renders a styled dropzone placeholder ("Drag & drop your
file") and a note "<tool> runs entirely in your browser — files never leave your
device." Real conversion wired in later steps. This is the ONLY client component
on the page; everything else is server-rendered for SEO.

TASK 6: Ad slot component (reserved-space, provider-agnostic) —
src/components/ads/AdSlot.tsx
'use client'. Props: placement ('top'|'in-result'|'below-content'|'sidebar'),
reservedHeight: number. ALWAYS render a div with explicit min-height=
reservedHeight so layout never shifts. Behind a single internal provider module
src/lib/ads/provider.ts (so switching AdSense->Ezoic later is one file). For now
the provider renders nothing (empty reserved box) — real AdSense added in Step 6.

TASK 7: sitemap + robots — src/app/sitemap.ts and src/app/robots.ts
- sitemap: home + every live tool's canonicalPath + (later) content pages.
- robots: allow all; Disallow /admin and /api; reference the sitemap URL.

TASK 8: Tests
- src/app/__tests__/page-metadata.test.ts: generateMetadata for each live slug
  returns correct title/canonical; unknown slug returns {}.
- src/lib/seo/__tests__/structuredData.test.ts: each LD builder returns valid
  shape; SoftwareApplication offers.price === "0".
- src/app/__tests__/sitemap.test.ts: sitemap includes every live tool path,
  excludes /admin.

After: npm run type-check, npm run test, npm run build. Confirm build output
lists 3 static routes (/heic-to-jpg, /svg-to-png, /pdf-to-png) + /sitemap.xml +
/robots.txt. Fix until green.
```

**VERIFICATION:**
```bash
npm run build              # static routes for all 3 tools generated
npm run test               # metadata + structuredData + sitemap tests PASS
npm run dev &              # then:
curl -s localhost:3000/heic-to-jpg | grep -o '<title>[^<]*</title>'   # has keyword title
curl -s localhost:3000/heic-to-jpg | grep -c '<h1'                    # exactly 1
curl -s localhost:3000/heic-to-jpg | grep -c 'application/ld+json'    # >=3 JSON-LD blocks
curl -s localhost:3000/sitemap.xml | grep -c 'heic-to-jpg'            # present
```

---

# ═══════════════════════════════════════════════════════
# STEP 3 — CLIENT CONVERSION ENGINE + WEB WORKER + LAZY WASM
# ═══════════════════════════════════════════════════════

```
We are building ConverterHub. Build the reusable client-side conversion engine:
file validation, a Web Worker harness, lazy converter loading, batch + ZIP, and
download — all generic, so any tool plugs in. NO heavy library is imported until
a file is chosen.

READ FIRST: src/lib/tools/converters/types.ts, registry.ts (getConverter),
src/components/tool/ToolWidgetMount.tsx.

GOAL: A <ConverterWidget config> client component that accepts files, validates
them, runs the slug's ConversionModule (in a Web Worker where the lib supports
it), shows progress, and offers downloads — with the heavy lib dynamically
imported only on first use.

TASK 1: File validation — src/lib/convert/validate.ts
- validateFile(file, config.input): checks extension, MIME, and MAGIC BYTES
  (read first bytes; e.g. HEIC 'ftyp', PDF '%PDF', SVG '<svg'/'<?xml'). Reject
  with a clear typed error {code, message}. Enforce maxFileSizeMB (safety only).
- validateBatch(files, config.input): enforce maxBatchFiles.

TASK 2: Worker harness — src/lib/convert/workerClient.ts + convert.worker.ts
- A typed message protocol: {type:'convert', slug, fileBuffer, options} ->
  {type:'progress'|'done'|'error', ...}. The worker dynamically imports the
  converter module for the slug (keeps main thread + initial bundle light).
- Fallback: if a converter must run on the main thread (e.g. needs DOM/Canvas
  like SVG), the harness detects a `runsOnMainThread` flag on the module and
  runs it inline instead of in the worker. Document why per converter.

TASK 3: Conversion orchestrator — src/lib/convert/engine.ts
- convertOne(slug, file, options): validate -> getConverter -> run (worker or
  inline) -> ConversionResult.
- convertMany(slug, files, options, onProgress): sequential or limited-parallel;
  collects results; on batch>1 zips via the `client-zip` package into one Blob.
- triggerDownload(result | zipBlob, filename).
All pure-ish, fully typed, with docstrings. No look-ahead at unconverted state.

TASK 4: The widget — src/components/tool/ConverterWidget.tsx
'use client'. Drag-drop + file picker (accept from config), shows selected files,
quality slider if config.output.qualityControl, output-format selector from
config.output.formats, a Convert button, a progress bar, per-file result rows
with Download buttons, and a "Download all (ZIP)" when batch. Errors show inline
(red), success shows a result preview where cheap. Reinforce "processed locally
in your browser" copy. Replace the placeholder in ToolWidgetMount with this.

TASK 5: A trivial reference converter to prove the pipeline —
src/lib/tools/converters/svg-to-png.ts  (do the REAL one now since it needs no
WASM: Canvas API). Mark runsOnMainThread=true (needs DOM Canvas).
  - Parse/sanitize SVG text with DOMPurify (SVG profile) BEFORE rendering.
  - Load into an Image, draw to a canvas at requested scale (1x/2x/4x) and
    width/height, preserve transparency, export image/png via canvas.toBlob.
  - outputFilename = original name with .png.
Register it in the getConverter map.

TASK 6: Tests
- src/lib/convert/__tests__/validate.test.ts: rejects wrong extension, wrong
  magic bytes, oversized; accepts valid samples (use tiny fixtures in
  src/test/fixtures/: a real .svg, a fake .heic header, a tiny %PDF).
- src/lib/tools/converters/__tests__/svg-to-png.test.ts (jsdom + canvas mock):
  valid SVG -> PNG blob, correct filename, transparent areas preserved; a
  script-injected SVG is sanitized (no <script> in rendered output).
- src/lib/convert/__tests__/engine.test.ts: convertMany with 2 files yields a
  ZIP; download filename correct.

After: npm run type-check, npm run test, npm run build. In the browser, /svg-to-png
must actually convert an SVG to a downloadable PNG, fully client-side. Fix until
green.
```

**VERIFICATION:**
```bash
npm run test               # validate + svg-to-png + engine tests PASS
npm run build              # WASM/heavy libs NOT in the main bundle (svg uses Canvas)
npm run dev &
# Browser: open /svg-to-png, drop an .svg, get a .png download. Network tab shows
# NO file upload request. DevTools Coverage: heic/pdf libs not loaded on this page.
```

---

# ═══════════════════════════════════════════════════════
# STEP 4 — HEIC→JPG (LAZY WASM) + PDF→PNG (pdf.js) CONVERTERS
# ═══════════════════════════════════════════════════════

```
We are building ConverterHub. Implement the two remaining launch converters as
plug-in modules. Prove that adding a converter = adding ONE module file + ONE
registry-map line, with heavy libraries lazy-loaded only on use.

READ FIRST: src/lib/tools/converters/types.ts, svg-to-png.ts (reference),
src/lib/convert/workerClient.ts, registry.ts.

GOAL: /heic-to-jpg and /pdf-to-png perform real, correct, fully client-side
conversions. The HEIC WASM (~2.7MB) and pdf.js load ONLY after a file is picked.

TASK 1: HEIC converter — src/lib/tools/converters/heic-to-jpg.ts
- Use the `heic-to` package (libheif under the hood). Install it. Configure/build
  so it does NOT require 'unsafe-eval' (CSP-safe); if the default build needs it,
  document the exact CSP directive required and prefer a wasm-unsafe-eval-only
  scope.
- convert(file, {outputFormat:'jpg'|'png', quality}): decode HEIC -> get a
  Blob/canvas -> export JPG (quality) or PNG. Handle multi-image HEIC (take the
  primary image; note this in a docstring). outputFilename -> .jpg/.png.
- The dynamic import of `heic-to` MUST live inside convert() (or the worker), so
  it is never in the page's initial bundle.
- Can run in the Web Worker (no DOM needed if using libheif's buffer API) —
  prefer worker; set runsOnMainThread=false. If a canvas is required, fall back
  to main thread and document why.

TASK 2: PDF converter — src/lib/tools/converters/pdf-to-png.ts
- Use Mozilla `pdfjs-dist`. Install it; wire its worker (pdf.worker) correctly
  for Next.js (import the worker URL; do NOT inline). Lazy-import inside convert().
- convert(file, {dpi:72|150|300, pages:'all'|number[]}): render each requested
  page to a canvas at the chosen DPI -> PNG. For multi-page, return multiple
  results (engine zips them). outputFilename -> name_p1.png, name_p2.png, ...
- runsOnMainThread=true (canvas rendering) unless an OffscreenCanvas worker path
  is implemented; if you use OffscreenCanvas, guard for browser support.

TASK 3: Register both in the getConverter map (registry.ts). Confirm the configs
from Step 1 already exist; adjust output options (heic: jpg/png + quality; pdf:
dpi + page selection) to match these modules.

TASK 4: Bundle-safety guard — src/lib/convert/__tests__/lazy-loading.test.ts
- Assert the static import graph of src/app/[toolSlug]/page.tsx does NOT include
  'heic-to' or 'pdfjs-dist' (e.g. by scanning the built page chunk, or by an
  architectural test that the converter modules are only referenced via the
  dynamic-import map, never statically). Fail loudly if a heavy lib leaks into a
  page chunk.

TASK 5: Converter tests (Vitest; use tiny real fixtures)
- heic-to-jpg.test.ts: a real tiny .heic fixture -> JPG blob, type image/jpeg,
  sane size>0, filename .jpg; quality param changes output size; PNG path works.
- pdf-to-png.test.ts: a 2-page tiny .pdf fixture -> 2 PNG results named _p1/_p2;
  dpi=300 yields larger canvas than dpi=72; page selection [1] yields 1 result.
- Add fixtures under src/test/fixtures/ (a minimal real .heic and a 2-page .pdf).

After: npm run type-check, npm run test, npm run build. In the browser convert a
real iPhone HEIC and a real multi-page PDF; both fully client-side, correct
output. Verify in DevTools that heic-to / pdfjs load ONLY after file selection.
Fix until green.
```

**VERIFICATION:**
```bash
npm run test               # heic + pdf converter tests + lazy-loading guard PASS
npm run build              # initial route bundles do NOT contain heic-to/pdfjs
npm run dev &
# Browser /heic-to-jpg: pick a HEIC -> JPG downloads; Network shows heic wasm
#   fetched ONLY after selecting the file, and NO upload of the user's file.
# Browser /pdf-to-png: pick a 2-page PDF -> ZIP of 2 PNGs; pdf.worker loaded lazily.
```

---

# ═══════════════════════════════════════════════════════
# STEP 5 — SECURITY HEADERS, CSP, CONSENT, POLICY PAGES
# ═══════════════════════════════════════════════════════

```
We are building ConverterHub. Lock down security and add the legal/consent pages
that ad networks (and the law) require BEFORE applying for ads.

READ FIRST: next.config.(js|ts), src/app/layout.tsx, the AdSlot/provider files.

GOAL: Strict security headers + CSP that still allow the WASM converters and the
(soon) ad/analytics scripts; a privacy-friendly consent banner with Google
Consent Mode; and Privacy/Cookie/About/Contact pages + ads.txt — the AdSense
approval prerequisites.

TASK 1: Security headers — middleware or next.config headers()
Set on all routes: Strict-Transport-Security (max-age, includeSubDomains,
preload), X-Content-Type-Options=nosniff, X-Frame-Options=DENY,
Referrer-Policy=strict-origin-when-cross-origin, Permissions-Policy (disable
camera/mic/geo). 

TASK 2: Content-Security-Policy — src/lib/security/csp.ts
Build a CSP string with a per-request nonce:
- default-src 'self'
- script-src 'self' 'nonce-...' + Google ad/analytics domains (documented list);
  add 'wasm-unsafe-eval' ONLY if a converter truly needs it (prefer builds that
  don't). Do NOT use blanket 'unsafe-eval'.
- worker-src 'self' blob:  (Web Workers + pdf.js worker)
- img-src 'self' data: blob:  ; style-src 'self' 'unsafe-inline' (Tailwind) or
  nonce; connect-src 'self' + analytics; frame-src ad domains; object-src 'none';
  base-uri 'self'; form-action 'self'.
Apply via middleware with the nonce passed to next/script. Document every
allow-listed domain and WHY in a comment.

TASK 3: Consent + Google Consent Mode — src/components/consent/ConsentBanner.tsx
'use client'. A minimal banner: Accept / Reject non-essential. Default Consent
Mode to 'denied' for ad_storage/analytics_storage until the user accepts (EU/UK/
CA compliance). Store choice in a first-party cookie. Expose a "Manage cookies"
link in the footer to re-open it. No third-party CMP required for launch.

TASK 4: Policy + info pages (static, real content)
src/app/privacy/page.tsx, /cookie-policy, /about, /contact. Write genuine,
specific copy: emphasize that file conversions happen locally and files are never
uploaded; describe ad cookies and analytics; give a contact method. These pages
must be linked in the footer and present in the sitemap.

TASK 5: ads.txt + footer
- public/ads.txt placeholder with a comment to fill the AdSense publisher line
  after approval (format: google.com, pub-XXXX, DIRECT, f08c47fec0942fa0).
- Global footer component with links: tools, Privacy, Cookie Policy, About,
  Contact, Manage cookies.

TASK 6: Tests
- src/lib/security/__tests__/csp.test.ts: CSP contains the required directives,
  has a nonce placeholder, does NOT contain 'unsafe-eval' (blanket), object-src
  is 'none'.
- e2e (Playwright) src/e2e/security-headers.spec.ts: GET / returns the headers;
  CSP present; consent banner appears on first visit and not after accepting.
- test_policy_pages_render (privacy/cookie/about/contact all 200, in sitemap).

After: npm run type-check, npm run test, npm run build, npm run test:e2e.
Verify the SVG/HEIC/PDF tools STILL work with the CSP active (Workers + WASM not
blocked). Fix until green.
```

**VERIFICATION:**
```bash
npm run test:e2e           # security-headers + consent specs PASS
npm run dev &
curl -sI localhost:3000/ | grep -i "content-security-policy"     # present, no blanket unsafe-eval
curl -sI localhost:3000/ | grep -i "x-frame-options"             # DENY
# Browser: convert an SVG/HEIC/PDF with CSP on -> still works (workers/wasm allowed).
# Consent banner shows on first load; ad/analytics storage denied until Accept.
```

---

# ═══════════════════════════════════════════════════════
# STEP 6 — ADS (ADSENSE) VIA PROVIDER-AGNOSTIC SLOTS + CWV GUARD
# ═══════════════════════════════════════════════════════

```
We are building ConverterHub. Wire real Google AdSense behind the existing
provider-agnostic AdSlot, with reserved space and non-blocking loads so Core Web
Vitals never regress. Switching networks later (Ezoic/Mediavine) must remain a
one-file change.

READ FIRST: src/components/ads/AdSlot.tsx, src/lib/ads/provider.ts,
src/app/layout.tsx, src/lib/security/csp.ts.

GOAL: Ads render in the reserved slots in PRODUCTION only, load non-blocking,
cause zero layout shift, and are fully removable/swappable from one provider file.

TASK 1: AdSense loader — src/lib/ads/provider.ts (the ONLY ad-network-specific
file)
- Load the AdSense script via next/script strategy="afterInteractive" with the
  CSP nonce, gated on: NODE_ENV==='production' AND consent accepted AND
  NEXT_PUBLIC_ADSENSE_CLIENT set. In dev/staging render an empty reserved box.
- Export renderAd(placement) used by AdSlot. Keep the network swap surface here.

TASK 2: AdSlot finalization — src/components/ads/AdSlot.tsx
- Always reserve min-height (and width on desktop sidebar) = reservedHeight, so
  CLS=0 whether or not an ad fills. Lazy-mount below-the-fold slots via
  IntersectionObserver (only initialize when ~200px from viewport). Never let an
  ad push the tool widget below the fold (top slot height-capped).

TASK 3: Map ad layout from config
ToolPageTemplate places slots per tool.adLayout:
  'standard'    -> top + in-result + below-content (+ desktop sidebar)
  'wide-result' -> emphasize the in-result slot (best post-conversion)
  'minimal'     -> below-content only.
in-result slot is revealed by ConverterWidget AFTER a successful conversion
(highest-value, least-intrusive moment) — pass a callback/state up.

TASK 4: Consent wiring
Ads only initialize after ConsentBanner acceptance (Consent Mode). On reject,
slots stay empty reserved boxes (non-personalized fallback only if you choose to
enable it — default: no ads without consent).

TASK 5: Lighthouse CI budget — lighthouserc.js + CI job
Configure Lighthouse CI to run against built /heic-to-jpg, /svg-to-png,
/pdf-to-png WITH ad slots present (mock the provider to render a filler box of
the reserved size so CLS is exercised). Assert budgets: LCP<2500ms, CLS<0.1,
TBT proxy for INP reasonable, performance score >=0.9. Fail the build if exceeded.

TASK 6: Tests
- src/components/ads/__tests__/AdSlot.test.ts: renders reserved min-height even
  with no ad; below-fold slot does not initialize until intersecting.
- src/lib/ads/__tests__/provider.test.ts: in non-prod or without consent,
  renderAd produces an empty reserved box (no script). One file controls network.

After: npm run type-check, npm run test, npm run build, then run Lighthouse CI.
CWV must pass WITH ad slots. Fix until green.
```

**VERIFICATION:**
```bash
npm run test               # AdSlot + provider tests PASS
npx lhci autorun           # LCP<2.5s, CLS<0.1, perf>=0.9 on all 3 tool pages WITH ads
# Confirm: removing/replacing the ad network touches ONLY src/lib/ads/provider.ts.
# Dev shows empty reserved ad boxes (no real ads, no layout shift).
```

---

# ═══════════════════════════════════════════════════════
# STEP 7 — PRODUCTION CI/CD: BRANCH GATES, TESTS, STAGING
# ═══════════════════════════════════════════════════════

```
We are building ConverterHub. Set up production-grade CI/CD so a half-built
feature can NEVER reach production. Gates: lint, type-check, unit, e2e, build,
audit, and Lighthouse — on every PR. Promotion flows feature -> develop(staging)
-> main(production).

READ FIRST: package.json scripts, existing test files, lighthouserc.js.

GOAL: GitHub Actions CI on every PR + branch protection + Vercel staging/preview
wiring, with ads disabled outside production.

TASK 1: CI workflow — .github/workflows/ci.yml
on: push & pull_request to [develop, main]. Job "quality" (Node 20, npm ci):
  npm run lint
  npm run type-check
  npm run test -- --run            # Vitest
  npm run build
  npm audit --audit-level=high
Job "e2e" (Playwright, after build): npm run test:e2e.
Job "lighthouse" (after build): npx lhci autorun (CWV budgets WITH ad fillers).
Cache npm + Playwright browsers.

TASK 2: Branch model + protection docs — docs/CONTRIBUTING.md
Document: main=production (no direct pushes), develop=staging, feature/*,
fix/*, experiment/* via PR only. List the exact GitHub branch-protection settings
to enable on main and develop (require PR, require the CI checks above to pass,
require up-to-date branch, no force-push/delete).

TASK 3: Environments — env handling
- .env.example with: NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_ADSENSE_CLIENT (prod only),
  analytics keys. Document that ads/analytics are PRODUCTION-ONLY (provider.ts
  already gates on NODE_ENV + env presence) so staging/preview never serve real
  ads (avoids invalid-traffic flags).
- Document Vercel setup in docs/DEPLOY.md: production branch=main, preview branch
  =develop, per-environment env vars, instant rollback.

TASK 4: Pre-commit (optional but recommended) — husky + lint-staged
Run eslint + tsc on staged files pre-commit so obvious breakage never even pushes.

TASK 5: Smoke e2e — src/e2e/smoke.spec.ts
- Home loads; each tool page loads with its H1 and the dropzone.
- An actual SVG->PNG conversion completes and a download is triggered
  (use Playwright download assertions). This is the "production is alive" check.

After: open a draft PR; confirm ALL CI jobs run and must pass. npm run test:e2e
locally green. Fix until green.
```

**VERIFICATION:**
```bash
# In CI (on a PR): all jobs PASS — lint, type-check, test, build, audit, e2e, lighthouse.
git checkout -b feature/ci-smoke-test
git push origin feature/ci-smoke-test
# Open PR to develop -> GitHub Actions runs every gate; merge blocked until green.
npm run test:e2e           # smoke spec: SVG->PNG conversion + download PASS
```

---

# ═══════════════════════════════════════════════════════
# STEP 8 — HOMEPAGE, NAV, FULL REGRESSION, LAUNCH CHECKLIST
# ═══════════════════════════════════════════════════════

```
We are building ConverterHub. Final step: a discoverable homepage + nav that
links every tool (internal linking = SEO), then a full regression proving every
invariant holds, and a launch checklist.

READ FIRST: src/lib/tools/registry.ts, ToolPageTemplate, sitemap.ts, all test
files from Steps 1-7.

GOAL: A homepage that lists all live tools (and "coming soon"), a header/footer
present on every page, and a green full test suite proving SEO, lazy-loading,
client-only conversion, CWV, and security are all intact.

TASK 1: Homepage — src/app/page.tsx (static)
- H1 with the brand value prop ("Free file converters that run in your browser —
  your files never leave your device").
- A grid of tool cards generated FROM the registry (icon, name, one-line SEO
  description, link). Live tools link out; coming-soon are styled disabled.
- Short SEO body + FAQ about privacy/no-upload. JSON-LD WebSite + ItemList.
- One below-the-fold ad slot (reserved).

TASK 2: Header/nav — src/components/layout/Header.tsx
Logo/home link + a "Tools" menu generated from getLiveTools() grouped by
category. Mobile-friendly. Present in layout so every page shares it. Footer from
Step 5 already global.

TASK 3: Internal linking pass
Ensure every tool page links to >=3 related live tools (same category first).
Homepage links to all. This builds the internal link graph crawlers love.

TASK 4: Full regression — src/__tests__/regression.test.ts
Assert invariants across ALL live tools (loop the registry, not hardcoded):
- every live tool: complete SEO, 200-400w intro, >=3 FAQ, >=3 HowTo steps.
- every live tool has a getConverter entry.
- generateMetadata returns unique titles (no duplicate <title> across tools).
- sitemap contains every live tool + policy pages; excludes /admin,/api.
- no page statically imports 'heic-to' or 'pdfjs-dist' (lazy guard from Step 4).
- structured data builders valid for every tool; SoftwareApplication price "0".
Plus:
- test_no_upload_anywhere: grep the client bundle/source for fetch/XHR POSTing
  file bodies to any origin -> there must be NONE (conversion is local-only).
- test_all_ad_slots_have_reserved_height.

TASK 5: Launch checklist — docs/LAUNCH.md
A literal checklist: GSC verified + sitemap submitted; AdSense applied (after
policy pages live + ads.txt filled); Plausible/Vercel Analytics on; Core Web
Vitals green in field/lab; 3 tools converting correctly on real files; Show HN /
Product Hunt / Reddit posts drafted (privacy angle); CONTEXT.md/README updated.

After:
1. npm run lint && npm run type-check && npm run test -- --run   (ALL green)
2. npm run build                                                 (succeeds)
3. npm run test:e2e                                              (smoke + security)
4. npx lhci autorun                                              (CWV pass with ads)
5. Finalize README.md + docs/LAUNCH.md.
```

**VERIFICATION — FINAL GATES:**
```bash
npm run lint && npm run type-check && npm run test -- --run    # ALL PASS
npm run build                                                  # succeeds, all routes static
npm run test:e2e                                               # smoke + security PASS
npx lhci autorun                                               # LCP<2.5s CLS<0.1 perf>=0.9 (with ads)
# Manual browser checklist:
# [ ] Home lists all tools from the registry; nav + footer on every page
# [ ] HEIC->JPG, SVG->PNG, PDF->PNG all convert REAL files, fully client-side
# [ ] Network tab: ZERO file uploads on any tool; heavy libs load only on file pick
# [ ] Each tool page: 1 <h1>, keyword <title>, canonical, >=3 JSON-LD blocks
# [ ] sitemap.xml lists 3 tools + policy pages; robots blocks /admin,/api
# [ ] Consent banner first visit; ads only in production + after consent
# [ ] Adding a 4th tool needs ONLY: 1 config file + 1 converter module + 1 map line
```

---

## SUMMARY OF WHAT THIS BUILD DELIVERS

| Concern | How it's solved |
|---|---|
| Scalability | Plug-in registry: new tool = 1 config + 1 converter module + 1 map line; route/SEO/sitemap/ads auto-generated |
| Zero server cost | All conversion client-side (WASM/Canvas/pdf.js); static hosting only |
| Privacy advantage | Files never uploaded; enforced by a test that bans file-POSTing |
| Top-5 SEO | Static pages, keyword slugs, unique meta, single H1, FAQ+HowTo JSON-LD, auto sitemap, internal linking |
| Core Web Vitals | Lazy WASM on file-pick, Web Workers, reserved ad slots, non-blocking ad scripts, Lighthouse CI gate |
| Ads-only revenue | Provider-agnostic AdSlot; AdSense now, Ezoic/Mediavine later = one-file swap; consent + ads.txt |
| Security | Strict CSP (no blanket unsafe-eval), security headers, SVG sanitization, magic-byte validation |
| Safe shipping | CI gates (lint/type/test/e2e/build/audit/lighthouse) + branch protection + staging promotion |

## ONE IMPORTANT HONEST NOTE

The three launch converters (HEIC→JPG, SVG→PNG, PDF→PNG) are **competitive**
keywords — Adobe, Canva, CloudConvert and many dedicated sites already rank.
This build gives you a genuinely faster, privacy-first (no-upload) product and a
machine to publish tools cheaply, but ranking top-5 still takes months of SEO and
will come most easily on the **long-tail** terms ("...no upload", "...free",
"...batch", "...without uploading"). Before building each NEW tool after launch,
spend 15 minutes verifying its real competition on Google (count dedicated tools
across 3 pages; check if giants dominate). Favor under-served niches — app-data-
export untanglers and cleanup/repair tools — over yet another generic image
converter. The architecture makes adding tools cheap; choosing the RIGHT tools is
the part that decides whether the traffic (and ad revenue) actually shows up.
