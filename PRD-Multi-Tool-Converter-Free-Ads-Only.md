# Product Requirements Document (PRD)
## Multi-Tool Browser-Based File Converter Platform — Free / Ads-Only Edition

**Document version:** 2.0
**Status:** Approved for build
**Product type:** SEO-driven, client-side file conversion tool hub
**Business model:** 100% free for all users — single revenue stream: display advertising
**Supersedes:** PRD v1.0 (removed all subscription, payment, paywall, and usage-limit systems)

---

## 1. Executive summary

### 1.1 Product vision
Build a fast, privacy-first, browser-based file-conversion platform where every conversion runs entirely on the user's device — no files are ever uploaded to a server. Every tool is completely free with no limits, no logins required, and no paywalls. This eliminates backend processing costs, gives a genuine privacy advantage over every major competitor (iLovePDF, Smallpdf, CloudConvert all upload files), and lets the business scale to millions of users at near-zero infrastructure cost.

The platform launches with 3 tools and adds one new tool every week. Each tool is a separate, SEO-optimized landing page engineered to rank in Google's top 5 results for its target keyword. **The single source of revenue is display advertising** (Google AdSense, later Ezoic/Mediavine/AdThrive as traffic grows).

### 1.2 What changed from v1.0
The following systems are **removed entirely**:
- All subscription plans, tiers, and pricing.
- Stripe / Razorpay / UPI payment integration.
- The paywall modal and "hit-your-limit" conversion flow.
- Per-user usage limits and the usage-counter / KV-store backstop.
- Free-vs-paid feature gating (batch limits, file-size caps tied to plans).
- The `plans` and `subscriptions` database tables.

The following are **kept and simplified**:
- The plug-in tool registry architecture (the core scalability win).
- The full SEO engine.
- The admin dashboard — now focused on content/SEO management and tool management only (no user/subscription management).
- Production-grade CI/CD.
- Security model (actually simpler now — far less sensitive data and no payment surface).

### 1.3 Why ads-only is a clean fit here
- **Zero conversion friction:** no signups, no payment, no limits. Users complete their task instantly, which lowers bounce rate and *helps* SEO rankings.
- **Volume is the model:** ad revenue scales directly with pageviews. A high-traffic free tool site monetizes through sheer volume — the same model that powers most of iLovePDF's reach.
- **Simpler to build:** no payment provider, no PCI considerations, no subscription state machine, no billing webhooks. The student-builder gets to launch faster and maintain less.
- **No login means almost no sensitive user data** to secure.

### 1.4 Launch scope (Phase 1)
| Tool | Target primary keyword | Library | Build complexity |
|------|------------------------|---------|------------------|
| HEIC to JPG converter | "heic to jpg converter no upload" | `heic-to` (libheif WASM) | Low |
| SVG to PNG converter | "svg to png converter transparent" | Canvas API | Very low |
| PDF to PNG converter | "pdf to png converter free" | `pdf.js` | Low–medium |

> Honest note carried over from research: these specific converters are competitive (Adobe/Canva/CloudConvert rank for the broad terms). The realistic ranking path is the long-tail "no upload" / "free" / "batch" / "private" qualifiers plus the genuine browser-local differentiator. Treat the tool list as a starting point and verify each new tool's competition on Google (15-min check) before building it.

### 1.5 Success metrics (12-month targets)
- 3 launch tools ranking in Google top 5–10 for primary long-tail keywords by month 6.
- 15+ tools live by month 4 (one per week).
- 10,000+ daily organic visitors by month 8.
- Core Web Vitals: all "Good" (LCP < 2.5s, INP < 200ms, CLS < 0.1).
- AdSense approved and serving by Phase 1 launch; transition to a higher-CPM ad network (Ezoic ~10k sessions/mo, then Mediavine/AdThrive at higher thresholds) as traffic grows.
- < $20/month total infrastructure cost at 10k daily users.

---

## 2. Goals and non-goals

### 2.1 Goals
- Rank top 5 on Google for targeted long-tail conversion keywords.
- Zero backend cost for the conversion workload (all client-side).
- A plug-in tool architecture: adding a tool = one config object + one conversion module.
- Maximize ad revenue per session via thoughtful, non-intrusive ad placement that does NOT harm Core Web Vitals or user trust.
- A secure admin dashboard to manage editable SEO/website copy and tool availability without code changes.
- Production-grade CI/CD with staging gates so incomplete features never reach production.

### 2.2 Non-goals (explicitly out of scope)
- Any payment, subscription, or paid tier.
- User accounts / login (not needed — no per-user state to store). *Optional future: a lightweight account only if a feature ever requires it; not in scope now.*
- Native mobile apps (responsive web covers mobile).
- Server-side conversion / heavy file processing on a backend.
- Multi-language UI (English first; i18n-ready architecture allowed but not built).

---

## 3. Target users and personas

### 3.1 Casual visitor (≈ 100% of traffic)
Arrives from a Google search for one specific conversion, uses the free tool, leaves. There is now only one user type that matters: a visitor who completes a task and views ads while doing so. Every product decision optimizes for: fast page, instant successful conversion, low bounce, and a clean ad experience that doesn't drive them away.

### 3.2 Admin (internal)
Manages editable site/SEO copy and tool availability through a secured dashboard without touching code.

---

## 4. Technology stack (final decisions)

| Layer | Choice | Why |
|-------|--------|-----|
| Framework | **Next.js 15 (App Router)** | Server-rendered/static HTML for perfect SEO; tool logic runs client-side via `"use client"`. Static generation per tool page. |
| Language | **TypeScript (strict mode)** | Type safety catches runtime bugs in CI before deploy. |
| Styling | **Tailwind CSS** | Fast, consistent, small CSS bundle. |
| Hosting / CDN | **Vercel** | Native Next.js host, global edge CDN, generous free tier, automatic preview deployments. (Cloudflare Pages is an equally valid free alternative.) |
| Conversion engine | **WebAssembly + browser APIs** | `heic-to` (HEIC), `pdf.js` (PDF render), Canvas API (SVG/image). All run on-device. |
| Database | **PostgreSQL via Supabase** (free tier) — *minimal use* | Stores ONLY editable CMS content, tool status, and admin accounts/audit log. No user data, no files, no subscriptions. *Could even be a flat file/CMS, but a small DB keeps the admin CMS clean.* |
| Admin auth | **Supabase Auth** (admin accounts only) | A handful of admin logins; no public auth. |
| Ads | **Google AdSense** (launch) → **Ezoic / Mediavine / AdThrive** (as traffic scales) | Primary and only revenue source. |
| Analytics | **Plausible** or **Vercel Analytics** + **Google Search Console** | Privacy-friendly analytics; GSC for ranking/indexing data. |
| CI | **GitHub Actions** | Free; runs lint/type/test/build gates on every PR. |

### 4.1 Why client-side conversion is non-negotiable
- **Cost:** A static site on Vercel/Cloudflare serving WASM tools costs ~$0 in compute regardless of conversion volume. This is what makes an ads-only model profitable — revenue scales with traffic while cost stays flat near zero.
- **Privacy = marketing:** "Your files never leave your device" is a true, defensible differentiator none of the big players can claim. It earns backlinks and word-of-mouth.
- **Speed:** No upload/download round trip. Conversion starts instantly → lower bounce → better rankings → more ad impressions.
- **Security:** No file ingestion endpoint = no file-based attack surface.

---

## 5. System architecture

### 5.1 High-level architecture (simplified — no payment/auth path for users)

```
                         ┌─────────────────────────────────┐
                         │         END USER BROWSER         │
                         │                                  │
                         │  ┌────────────────────────────┐  │
                         │  │  Tool UI (React client)    │  │
                         │  │  + WASM conversion engine  │  │
                         │  │  (files processed locally) │  │
                         │  │  + Ad slots (AdSense)      │  │
                         │  └────────────────────────────┘  │
                         └──────────────┬───────────────────┘
                                        │ (only: page HTML + ad scripts.
                                        │  NO file upload, NO auth, NO payment)
                                        ▼
        ┌──────────────────────────────────────────────────────────┐
        │                  VERCEL EDGE / CDN                         │
        │  - Statically generated tool pages (SEO HTML)              │
        │  - Edge middleware (security headers, admin route gate)    │
        └───────────────┬──────────────────────────┬─────────────────┘
                        │                          │
              ┌─────────▼─────────┐      ┌──────────▼──────────┐
              │  Next.js API      │      │   Static assets     │
              │  routes           │      │   (WASM, JS, CSS)   │
              │  (ADMIN ONLY:     │      │                     │
              │   CMS save/read)  │      └─────────────────────┘
              └─────────┬─────────┘
                        │ (admin only)
              ┌─────────▼─────────┐      ┌──────────────┐
              │ PostgreSQL        │      │  Supabase    │
              │ (CMS content,     │      │  Auth        │
              │ tool status,      │      │ (admins only)│
              │ admin audit log)  │      └──────────────┘
              └───────────────────┘
```

**Key simplification vs v1.0:** the entire public-facing path is now static HTML + client-side JS + ad scripts. The backend exists only for the admin CMS. The average user's browser never makes an authenticated or payment call.

### 5.2 The plug-in tool architecture (unchanged core — still the key to scalability)

Adding a new tool must NOT require changing core code. Each tool = a **config object** + a **conversion module**. Routing, SEO metadata, sitemap entry, and UI are generated automatically from the config.

#### 5.2.1 Tool config schema (simplified — limit/plan fields removed)
```typescript
// lib/tools/types.ts
export interface ToolConfig {
  slug: string;                    // "heic-to-jpg" -> URL /heic-to-jpg
  category: 'image' | 'document' | 'audio' | 'video' | 'data';
  status: 'live' | 'coming-soon' | 'beta';

  // SEO fields (editable later via admin CMS)
  seo: {
    title: string;                 // <title> tag
    metaDescription: string;
    h1: string;
    keywords: string[];
    canonicalPath: string;
  };

  // On-page content (editable via admin CMS)
  content: {
    intro: string;                 // 200-400 word SEO body
    howToSteps: string[];
    faq: { q: string; a: string }[];
    formatExplainer: string;       // "What is HEIC?" block
  };

  // Functional config (NO plan-based limits — generous universal caps only)
  input: {
    acceptedMimeTypes: string[];   // ["image/heic", "image/heif"]
    acceptedExtensions: string[];  // [".heic", ".heif"]
    maxFileSizeMB: number;         // a single generous technical cap, e.g. 200
    maxBatchFiles: number;         // a single generous cap, e.g. 50
  };
  output: {
    formats: string[];             // ["jpg", "png"]
    defaultFormat: string;
    qualityControl: boolean;
  };

  // Ad layout hint (optional): where this tool's page should render ad slots
  adLayout?: 'standard' | 'wide-result' | 'minimal';
}
```

> Note: `maxFileSizeMB` / `maxBatchFiles` now exist only as **technical safety limits** to prevent a browser tab from crashing on absurd inputs — not as monetization gates. Set them generously.

#### 5.2.2 Conversion module contract (unchanged)
```typescript
export interface ConversionModule {
  slug: string;
  convert: (file: File, options: ConversionOptions) => Promise<ConversionResult>;
}
export interface ConversionResult {
  blob: Blob;
  outputFilename: string;
  outputMimeType: string;
}
```

#### 5.2.3 Registry (unchanged)
```typescript
// lib/tools/registry.ts
import { heicToJpgConfig } from './configs/heic-to-jpg';
import { svgToPngConfig } from './configs/svg-to-png';
import { pdfToPngConfig } from './configs/pdf-to-png';

export const TOOL_REGISTRY: ToolConfig[] = [
  heicToJpgConfig, svgToPngConfig, pdfToPngConfig,
];
export const getToolBySlug = (slug: string) =>
  TOOL_REGISTRY.find(t => t.slug === slug && t.status === 'live');
export const getLiveTools = () =>
  TOOL_REGISTRY.filter(t => t.status === 'live');
```

#### 5.2.4 Dynamic routing — one template serves all tools (unchanged)
```
app/
  [toolSlug]/
    page.tsx          // generates SEO metadata + renders ToolPage from config
    opengraph-image.tsx
  sitemap.ts          // auto-built from registry (live tools only)
  robots.ts
```

```typescript
// app/[toolSlug]/page.tsx
import { getToolBySlug, getLiveTools } from '@/lib/tools/registry';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

export function generateStaticParams() {
  return getLiveTools().map(t => ({ toolSlug: t.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ toolSlug: string }> }
): Promise<Metadata> {
  const { toolSlug } = await params;
  const tool = getToolBySlug(toolSlug);
  if (!tool) return {};
  return {
    title: tool.seo.title,
    description: tool.seo.metaDescription,
    keywords: tool.seo.keywords,
    alternates: { canonical: tool.seo.canonicalPath },
    openGraph: { title: tool.seo.title, description: tool.seo.metaDescription, type: 'website' },
  };
}

export default async function ToolPage(
  { params }: { params: Promise<{ toolSlug: string }> }
) {
  const { toolSlug } = await params;
  const tool = getToolBySlug(toolSlug);
  if (!tool) notFound();
  return <ToolPageTemplate config={tool} />;
}
```

**Result:** adding tool #16 = one config + one converter module. Page, SEO tags, sitemap entry, routing, and ad slots all appear automatically. No core code changes. No risk to existing tools.

---

## 6. Detailed tool specifications (Phase 1)

### 6.1 HEIC to JPG converter
- **URL:** `/heic-to-jpg`
- **Primary keyword:** "heic to jpg converter no upload"
- **Secondary:** "convert heic to jpg free", "heic to jpg without uploading", "batch heic to jpg"
- **Library:** `heic-to` (libheif 1.21+; build WITHOUT `unsafe-eval` to stay CSP-compatible). Fallback: `heic2any`.
- **Flow:** drop `.heic`/`.heif` → decode in a Web Worker → render to canvas → export JPG/PNG blob → download. Batch = ZIP via `client-zip`.
- **Output:** JPG (quality slider 0.1–1.0), PNG.
- **Limits:** none for the user. Technical safety cap only (e.g. 200 MB / 50 files) to protect the browser tab.
- **Performance:** lazy-load the ~2.7 MB WASM library ONLY when the user selects a file — never on initial page load (protects LCP/SEO/ad viewability).

### 6.2 SVG to PNG converter
- **URL:** `/svg-to-png`
- **Primary keyword:** "svg to png converter transparent background"
- **Library:** native Canvas API (no heavy WASM).
- **Features:** custom output width/height, transparent background preserved, scale multiplier (1x/2x/4x).
- **Security:** sanitize SVG input with DOMPurify (SVG profile) before rendering — SVGs can embed scripts.

### 6.3 PDF to PNG converter
- **URL:** `/pdf-to-png`
- **Primary keyword:** "pdf to png converter free"
- **Library:** `pdf.js` (Mozilla). Render each page to canvas → export PNG; multi-page → ZIP.
- **Features:** DPI selector (72/150/300), select specific pages or all.
- **Limits:** none for the user; technical safety cap only.

---

## 7. Advertising & monetization (the only revenue stream)

### 7.1 Principle
Ads are the entire business model, but ad placement must never sabotage the two things that *generate* the traffic: SEO rankings and user trust. A page that loads slowly or feels spammy ranks lower and bounces harder — which destroys ad revenue. So ad strategy is balanced against Core Web Vitals and UX at all times.

### 7.2 Ad network roadmap
| Stage | Network | Requirement | Notes |
|-------|---------|-------------|-------|
| Launch | **Google AdSense** | Site live + original content | Easiest approval; modest CPM. |
| ~10k sessions/mo | **Ezoic** | ~10k monthly visits | Higher CPM, AI ad placement, Core-Web-Vitals-aware modes. |
| 50k sessions/mo | **Mediavine** | 50k monthly sessions | Significantly higher CPM. |
| 100k pageviews/mo | **AdThrive (Raptive)** | 100k monthly pageviews | Top-tier CPM. |

Architecture must make swapping the ad provider a **config change**, not a rewrite (see §7.5).

### 7.3 Ad placement rules (per tool page)
- **Above-the-fold:** at most ONE ad, and it must have a reserved fixed-size container to prevent layout shift (CLS). Never place an ad that pushes the tool itself below the fold — the tool must be immediately usable.
- **In-result / post-conversion:** the highest-value, least-intrusive slot is AFTER a successful conversion (the user is satisfied and waiting to download). Place a prominent ad in the results area.
- **Below content:** ads within/after the SEO body content and FAQ.
- **Sidebar (desktop only):** one sticky sidebar slot on wide viewports.
- **No interstitials, no pop-ups, no auto-playing video with sound, no ads that obscure the tool.** These tank trust and violate ad-network policies.

### 7.4 Core Web Vitals protection (critical — ads are the #1 CLS/LCP risk)
- Every ad slot has an explicit reserved height/width container so ad load causes ZERO layout shift (protects CLS).
- Ad scripts load with `next/script` strategy `afterInteractive` or `lazyOnload` — never blocking initial render (protects LCP).
- Lazy-load below-the-fold ad slots only when near viewport.
- Lighthouse CI budget enforced on every PR (build fails if ads regress LCP/CLS — see §11.6).

### 7.5 Ad abstraction layer (swap networks without a rewrite)
```typescript
// components/ads/AdSlot.tsx  — single component all pages use
// Switching network = change the provider implementation behind this, not the pages.
interface AdSlotProps {
  placement: 'top' | 'in-result' | 'below-content' | 'sidebar';
  reservedHeight: number;   // enforce reserved space -> zero CLS
}
```
All pages render `<AdSlot placement="..." reservedHeight={...} />`. The actual network (AdSense/Ezoic/etc.) is wired up once inside this component, so migrating providers later touches one file.

### 7.6 Compliance for ads
- **Consent management:** a privacy-friendly consent banner (e.g. Cookiebot free tier, or AdSense's built-in GDPR/CCPA consent + Google's Consent Mode) — required for serving personalized ads to EU/UK/California traffic.
- **ads.txt** file at the domain root (required by AdSense to verify authorized sellers).
- Clear **Privacy Policy** describing ad cookies, and a **Cookie Policy**.

---

## 8. Admin dashboard requirements (scoped down — no users/subscriptions)

A role-gated area at `/admin`, accessible only to admin accounts. With subscriptions and public user accounts removed, the dashboard now does three things.

### 8.1 Capabilities
1. **Content / SEO management (CMS) — no code editing**
   - Edit each tool's `seo.title`, `metaDescription`, `h1`, `keywords`.
   - Edit each tool's on-page content (intro, how-to steps, FAQ, format explainer).
   - Edit global site copy (homepage hero, footer, about, privacy/cookie policy).
   - Changes write to a `content` table; pages regenerate via ISR (revalidate on save) so Googlebot still gets static HTML while content stays editable.
2. **Tool management**
   - Toggle a tool's `status` (live / coming-soon / beta) without a deploy.
   - Adjust per-tool technical safety caps (max file size / batch) and the `adLayout` hint.
3. **Lightweight analytics overview**
   - Top tools by pageviews, bounce rate, and (optionally) estimated ad revenue, pulled from analytics + the ad network's reporting (linked, not rebuilt).

### 8.2 What was removed from the v1.0 admin
- User management (no public users).
- Manual plan assignment / subscription management.
- Refunds / billing.
- Revenue-from-subscriptions views.

### 8.3 CMS content schema (unchanged)
```sql
CREATE TABLE content (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope       TEXT NOT NULL,        -- 'tool:heic-to-jpg' | 'global:homepage'
  key         TEXT NOT NULL,        -- 'seo.title' | 'content.intro'
  value       TEXT NOT NULL,
  updated_by  UUID,                 -- admin id
  updated_at  TIMESTAMPTZ DEFAULT now(),
  UNIQUE(scope, key)
);
```

### 8.4 Content read strategy (preserves SEO + freshness)
- Tool pages statically generated at build time using config defaults.
- On admin save, call `revalidatePath('/[toolSlug]')` (Next.js ISR) → page regenerates with new content in seconds.
- Defaults live in the tool config; admin overrides in the `content` table take precedence.

### 8.5 Admin security
- `role = 'admin'` accounts only; `/admin` protected by middleware checking session + role.
- All admin mutations logged to an `audit_log` table.
- 2FA strongly recommended for admin accounts.
- Rate-limited admin endpoints.

---

## 9. SEO strategy & requirements (unchanged priority — still the entire acquisition strategy)

> With no paid acquisition and no subscriptions, ad revenue depends 100% on organic traffic volume. SEO is even more central now. These are hard requirements.

### 9.1 On-page (per tool, enforced by the page template)
- Unique `<title>` with primary keyword near the front (≤ 60 chars).
- Meta description (≤ 155 chars) with a click-driving promise ("free, no upload, instant").
- Single `<h1>` containing the primary keyword.
- Clean URL `/heic-to-jpg` — keyword in slug, no query params, no hash routing.
- Canonical tag on every page (absolute URL) to avoid duplicate-content issues.
- 200–400 words of unique body content below the tool.
- FAQ block with FAQPage structured data.
- "How to" steps with HowTo structured data.
- Internal links to related tools (distributes link equity, raises pages/session → more ad impressions).

### 9.2 Structured data (JSON-LD) — every tool page emits
- `SoftwareApplication` (name, category, `offers` price = 0 — genuinely free now).
- `FAQPage` from the FAQ content.
- `HowTo` from the how-to steps.
- `BreadcrumbList`.
Implement as a reusable server component `<JsonLd data={...} />`.

### 9.3 Technical SEO
- Auto-generated `sitemap.ts` from the tool registry (live tools only) + content pages.
- `robots.ts` allowing tool/content pages; disallowing `/admin`, `/api`.
- Static generation (SSG) for all tool & marketing pages.
- `metadataBase` + title template in root layout.
- hreflang-ready architecture for future localization.
- `next/image` (AVIF/WebP, lazy load, explicit dimensions to prevent CLS).
- No layout shift: reserve dimensions for both the tool widget AND every ad slot; defer WASM until file selection.

### 9.4 Core Web Vitals (ranking factor — hard targets)
| Metric | Target | How |
|--------|--------|-----|
| LCP | < 2.5s | Static HTML, no render-blocking JS, lazy-load WASM, non-blocking ad scripts |
| INP | < 200ms | Run conversion in Web Workers (off main thread) |
| CLS | < 0.1 | Reserve widget AND ad-slot dimensions; sized images/fonts |
| TTFB | < 600ms | Edge CDN, static pages |

**Two critical rules:** (1) heavy WASM libs load only on file selection; (2) every ad slot reserves fixed space and ad scripts never block render. Ads are the single biggest CWV risk in this model — treat their performance budget as non-negotiable.

### 9.5 Content engine (free traffic beyond tool pages → more ad inventory)
Per tool, also publish: a "How to convert X to Y on Windows/Mac/iPhone" article, a "What is [format]" explainer, and a "[Format A] vs [Format B]" comparison. Each is a separate rankable URL with its own ad slots.

### 9.6 Off-page (free distribution)
- Free tool directories (there.re, AlternativeTo, tool directories).
- "Show HN" on Hacker News (privacy/no-upload angle).
- Product Hunt launch per major tool.
- Genuine Reddit answers in r/webdev, r/mac, r/windows, r/graphic_design, r/photography.
- Dev.to / Hashnode build-in-public articles linking back.
- GitHub repo with README linking to live tools.

### 9.7 AdSense approval prerequisite
AdSense requires real content and key policy pages before approval. Ensure at launch: Privacy Policy, Cookie Policy, About, and Contact pages exist; tool pages have the 200–400 word original content blocks; navigation is clean. Apply once the 3 tools + content + policy pages are live.

### 9.8 Realistic ranking timeline
- Months 1–2: indexing, near-zero traffic (normal). Apply for AdSense.
- Months 3–4: long-tail pages appear; trickle traffic + first ad revenue.
- Months 5–6: compounding; primary long-tail keywords reach top 5–10; revenue grows; consider Ezoic.
- Months 8–12: 10k+ daily visitors achievable with consistent tool + content additions.

---

## 10. Security & privacy requirements (simpler than v1.0 — no payments, no public user data)

### 10.1 Inherent advantages
- Files processed client-side and never uploaded → no malicious-upload / file-storage / parser-exploit surface.
- No payments → no PCI scope, no payment-fraud surface.
- No public user accounts → almost no sensitive personal data to breach.

### 10.2 Application security
- **Strict Content-Security-Policy (CSP):** restrict script/style/connect/img to self + explicitly allowed origins (AdSense/ad network, analytics, consent tool). This is the most important XSS defense. Build `heic-to` without `'unsafe-eval'`; scope `'wasm-unsafe-eval'` narrowly if required. *Note: ad networks require allow-listing their domains in the CSP — document these carefully.*
- **Security headers** (middleware / `next.config`): `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.
- **SVG sanitization:** DOMPurify (SVG profile) on any uploaded SVG before rendering.
- **Input validation:** validate MIME + extension + magic bytes client-side; reject unexpected types.
- **No `dangerouslySetInnerHTML`** with unsanitized content.

### 10.3 Admin security
- Admin accounts only (Supabase Auth); passwords hashed (argon2/bcrypt); HttpOnly + Secure + SameSite cookies.
- 2FA recommended/required for admins.
- Rate-limit admin auth endpoints; CSRF protection on admin mutations.
- `/admin` and `/api/admin/*` gated by middleware (session + role).

### 10.4 Data protection & privacy
- Store the minimum: CMS content, tool config overrides, admin accounts, audit log. **No user files. No public user accounts. No payment data.**
- DB access via parameterized queries / ORM (Prisma or Supabase client) → no SQL injection.
- Supabase Row-Level Security on admin/content tables.
- Secrets in Vercel environment variables; never in code or client bundle (`NEXT_PUBLIC_` only for genuinely public values).
- **Ad/privacy compliance:** consent banner + Consent Mode for personalized ads (GDPR/CCPA), `ads.txt`, Privacy & Cookie policies.

### 10.5 Dependency & supply-chain security
- `npm audit` + Dependabot in CI; block high-severity vulnerabilities.
- Pin dependency versions; review WASM library sources (they handle user files in-browser).
- Subresource Integrity (SRI) for any self-hosted CDN scripts where feasible (note: ad scripts are third-party and excluded from SRI by nature — contain them via CSP instead).

---

## 11. CI/CD & DevOps (production-grade — unchanged)

### 11.1 Branch strategy
- `main` — production. No direct pushes ever. Protected.
- `develop` — staging integration branch; auto-deploys to staging URL.
- `feature/*`, `fix/*`, `experiment/*` — all work; merged via PR.

### 11.2 GitHub branch protection
On `main` and `develop`: require PR before merge; require status checks (CI) to pass; require branch up to date; no force pushes/deletions.

### 11.3 CI pipeline (GitHub Actions, every PR)
```yaml
name: CI Pipeline
on:
  push: { branches: [develop, main] }
  pull_request: { branches: [develop, main] }
jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'npm' }
      - run: npm ci
      - run: npm run lint
      - run: npm run type-check        # tsc --noEmit
      - run: npm run test              # Vitest
      - run: npm run build             # full prod build (catches WASM/import errors)
      - run: npm audit --audit-level=high
```

### 11.4 Deployment flow (Vercel + Git gates)
1. Build feature on `feature/*`.
2. Open PR → CI runs + Vercel preview deployment (unique URL).
3. Test preview on desktop + mobile.
4. Merge to `develop` → auto-deploy to staging.
5. Verify on staging.
6. PR `develop → main` → CI runs → merge → production deploy.

A half-built feature on a feature branch can never crash production, because production only receives code that passed CI and was promoted through staging.

### 11.5 Environments
| Env | Branch | Ads | DB |
|-----|--------|-----|-----|
| Production | `main` | live ad units | prod DB |
| Staging | `develop` | ads disabled or test units | staging DB |
| Preview | PR branches | ads disabled | staging DB |

> Disable real ad units outside production to avoid invalid-traffic flags from your ad network.

### 11.6 Testing requirements
- **Unit (Vitest):** every converter module (file-type acceptance, output filename, error handling on corrupt input).
- **Integration:** CMS save/read + ISR revalidation; admin auth/role gating.
- **E2E (Playwright, key flows):** load a tool page → convert a sample file → download.
- **Lighthouse CI:** assert CWV budgets on PRs (fail build if LCP/CLS regress — *with ad slots present*, since ads are the main CWV risk).

### 11.7 Monitoring & rollback
- Sentry for client + server errors.
- Uptime monitoring on key pages.
- Vercel instant rollback to previous deployment.
- Audit log for all admin actions.

---

## 12. Database schema summary (greatly reduced)

```sql
-- Only what the admin CMS needs. No public users, no subscriptions, no usage counters.
admins      (id, email, password_hash, role, totp_secret, created_at)
content     (id, scope, key, value, updated_by, updated_at)   -- editable SEO/site copy
tool_state  (id, slug, status, max_file_mb, max_batch, ad_layout, updated_at) -- admin overrides of config
audit_log   (id, admin_id, action, target, metadata JSONB, created_at)
```
- Row-Level Security on all tables; only admin role can write.
- `content` + `tool_state` are admin-writable, public-readable (for live rendering).
- *Optional:* the project can run with NO database at all if CMS editing isn't needed day-one — tool config lives in code and content edits ship via Git. Add the DB/CMS when non-technical editing becomes valuable.

---

## 13. Phased roadmap

### Phase 0 — Foundation (Week 0)
- Repo + branch strategy + CI/CD + Vercel envs.
- Next.js skeleton, tool registry pattern, page template, sitemap/robots, security headers, CSP.
- Ad abstraction layer (`<AdSlot>`) with reserved-space containers (AdSense wired but can run empty until approved).
- Consent banner, Privacy/Cookie/About/Contact pages, `ads.txt`.
- Admin dashboard shell (CMS editor, tool status toggle) — optional if launching DB-less.

### Phase 1 — Launch (Week 1)
- Ship 3 tools: HEIC→JPG, SVG→PNG, PDF→PNG.
- Full SEO on each (metadata, JSON-LD, 200–400w content, FAQ).
- Submit sitemap to Google Search Console.
- Apply for AdSense once content + policy pages are live.
- Launch on Hacker News / Product Hunt / Reddit.

### Phase 2 — Cadence (Weeks 2–16)
- One new tool per week. **Verify each tool's Google competition (15-min check) before building** — prefer long-tail / weak-incumbent niches (app-export untanglers, cleanup/repair tools) over saturated generic converters.
- Publish supporting how-to / what-is / vs content per tool (more ad inventory).
- Migrate AdSense → Ezoic around ~10k sessions/mo for higher CPM.
- Continuously protect Core Web Vitals as ad density grows.

### Phase 3 — Scale
- At 50k+ sessions/mo → Mediavine; at 100k+ pageviews/mo → AdThrive.
- Expand into verified-gap niches surfaced in research (app-data-export untanglers, conversation-export formatters, cleanup/repair tools).

---

## 14. Risks & mitigations
| Risk | Impact | Mitigation |
|------|--------|------------|
| Generic converters are saturated (Adobe/Canva/CloudConvert) | Hard to rank | Target long-tail "no upload"/"free"/"batch"; verify each tool's competition before building; prefer under-tooled niches |
| Ads hurt Core Web Vitals | Lower rankings → less traffic → less revenue | Reserved ad containers, non-blocking ad scripts, Lighthouse CI budget with ads present |
| Heavy WASM hurts page speed | Lower rankings | Lazy-load WASM only on file selection |
| SEO takes months | No early revenue | Set expectations; HN/PH/Reddit for early traffic + backlinks |
| AdSense rejection / policy strike | No revenue | Real content + policy pages before applying; no intrusive ad formats; valid `ads.txt` + consent |
| Low CPM early (AdSense) | Thin revenue at first | Plan migration to Ezoic/Mediavine/AdThrive as traffic milestones hit |
| SVG script injection | XSS | DOMPurify + strict CSP |
| Half-built feature reaches prod | User trust + SEO damage | Branch protection + CI gates + staging promotion |
| Invalid traffic from test ads | Ad account flagged | Disable live ad units outside production |

---

## 15. Definition of done (per tool)
A tool is "done" only when:
1. Conversion works correctly client-side on desktop + mobile, including edge cases (corrupt file, wrong format, oversized file).
2. WASM (if any) lazy-loads only on file selection.
3. Page has unique title, meta, H1, canonical, 200–400w content, FAQ + HowTo JSON-LD.
4. Added to sitemap automatically via the registry.
5. Ad slots render with reserved space and do NOT regress CWV (verified in Lighthouse CI).
6. Unit tests for the converter pass in CI.
7. Lighthouse: LCP < 2.5s, CLS < 0.1, INP < 200ms (with ads present).
8. Reviewed on a Vercel preview, promoted through staging, then production.

---

## 16. Summary of the model in one paragraph
Every tool is free, runs entirely in the user's browser (no uploads, no server compute), and requires no login. The only revenue is display advertising, which scales with organic traffic while infrastructure cost stays near zero. The plug-in tool registry makes adding tools a one-config-one-module task; the SEO engine makes each tool a ranking entry point; the ad abstraction layer protects Core Web Vitals and makes ad-network migration a one-file change; and production-grade CI/CD ensures incomplete work never reaches users. Success is a compounding library of fast, genuinely useful, privacy-first tools that rank on Google and monetize through volume.

---

*End of PRD v2.0 (Free / Ads-Only Edition)*
