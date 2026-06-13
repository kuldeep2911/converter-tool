# Launch checklist

Work top to bottom. Each item is a hard gate for a credible, monetizable launch.

## 1. Build quality (all green)

- [ ] `npm run lint` passes
- [ ] `npm run type-check` passes
- [ ] `npm run test -- --run` passes (unit + regression invariants)
- [ ] `npm run build` succeeds
- [ ] `npm run test:e2e` passes (security headers, consent, smoke conversion)
- [ ] `npx lhci autorun` passes — LCP < 2.5s, CLS < 0.1, perf ≥ 0.9 **with ad slots**
- [ ] CI is green on `main` and branch protection is enabled (see `docs/CONTRIBUTING.md`)

## 2. The tools actually work (real files, real devices)

- [ ] HEIC → JPG converts a real iPhone `.heic` to a downloadable JPG
- [ ] SVG → PNG converts a real `.svg` (transparency preserved) to a PNG
- [ ] PDF → PNG converts a real multi-page `.pdf` to a ZIP of PNGs
- [ ] Verified on desktop **and** mobile browsers
- [ ] DevTools Network tab shows **zero file uploads** on every tool
- [ ] Heavy libraries (heic-to / pdfjs) load **only after** a file is selected
- [ ] Edge cases handled: wrong format, corrupt file, oversized file show a clear error

## 3. SEO & indexing

- [ ] Each tool page: one `<h1>`, keyword `<title>`, canonical, ≥ 3 JSON-LD blocks
- [ ] `sitemap.xml` lists all live tools + policy pages; `robots.txt` blocks `/admin`, `/api`
- [ ] Google Search Console: domain verified
- [ ] Sitemap submitted in Search Console
- [ ] Internal linking present: header Tools menu, footer, homepage grid, related-tools

## 4. Advertising (AdSense)

- [ ] Privacy Policy, Cookie Policy, About, and Contact pages are live
- [ ] `public/ads.txt` filled with your AdSense publisher line
- [ ] Consent banner shows on first visit; Consent Mode defaults to denied
- [ ] `NEXT_PUBLIC_ADSENSE_CLIENT` set in Vercel **Production only** (never Preview)
- [ ] Applied for AdSense once the above content is live
- [ ] After approval: confirm ads render in production and CLS stays < 0.1

## 5. Analytics & monitoring

- [ ] Privacy-friendly analytics on (Plausible or Vercel Analytics)
- [ ] Core Web Vitals monitored in the field (CrUX / Search Console), not just lab
- [ ] Error monitoring considered (e.g. Sentry) for client errors

## 6. Launch distribution (privacy / no-upload angle)

- [ ] "Show HN" post drafted — emphasize files never leave the browser
- [ ] Product Hunt launch drafted for the strongest tool
- [ ] Genuine Reddit answers drafted (r/mac, r/windows for HEIC; r/graphic_design for SVG)
- [ ] Submitted to free tool directories (AlternativeTo, etc.)

## 7. Docs

- [ ] `README.md` finalized (badge, tools, architecture, dev commands)
- [ ] `docs/CONTRIBUTING.md` and `docs/DEPLOY.md` reflect the live setup

## 8. Adding the next tool (weekly cadence)

Adding a tool must stay a one-config + one-converter + one-map-line change:

- [ ] 15-minute Google competition check before building (favor long-tail / weak-incumbent)
- [ ] Add `src/lib/tools/configs/<slug>.ts` (real SEO copy, 200–400w intro, FAQ, HowTo)
- [ ] Add `src/lib/tools/converters/<slug>.ts` (client-side conversion)
- [ ] Add the `CONVERTER_LOADERS` entry in `src/lib/tools/registry.ts`
- [ ] Flip `status` to `"live"` — route, SEO, sitemap, JSON-LD, and ad slots appear automatically
