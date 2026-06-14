# Deployment (Vercel)

ConverterHub is a static-first Next.js 15 app. Hosting is Vercel; conversions run
entirely client-side, so there is no server compute to scale.

## One-time setup

1. **Import the repo** into Vercel (New Project → import `converter-tool`).
2. **Framework preset:** Next.js (auto-detected). Build command `next build`,
   output handled by Vercel automatically. The Node version is pinned to **20.x**
   (`engines.node` in `package.json` and `.nvmrc`), matching CI — Vercel honours
   it automatically, so no dashboard change is required.
3. **Production branch:** set to `main`
   (Settings → Git → Production Branch = `main`).
4. **Preview branches:** every other branch (including `develop`) gets an
   automatic Preview Deployment with a unique URL on each push/PR.

## Branch → environment mapping

| Vercel environment | Git branch | Ads | Notes |
|--------------------|-----------|-----|-------|
| Production | `main` | **Live** | Real AdSense units |
| Preview (staging) | `develop` | Disabled | Treat as staging; verify here |
| Preview | `feature/*`, `fix/*`, … | Disabled | Per-PR preview URL |

Ads/analytics are **production-only** by construction: `src/lib/ads/provider.tsx`
serves ads only when `NODE_ENV==='production'` AND `NEXT_PUBLIC_ADSENSE_CLIENT`
is set. Vercel Preview deployments run with `NODE_ENV==='production'` too, so to
guarantee no ads outside the real site, **only set `NEXT_PUBLIC_ADSENSE_CLIENT`
in the Production environment** (see below).

## Environment variables

Set these in **Settings → Environment Variables**, scoping each to the right
environment. See `.env.example` for the full list.

| Variable | Production | Preview | Development |
|----------|-----------|---------|-------------|
| `NEXT_PUBLIC_SITE_URL` | `https://converterhub.app` | preview URL or prod | `http://localhost:3000` |
| `NEXT_PUBLIC_ADSENSE_CLIENT` | `ca-pub-…` | **unset** | unset |
| `NEXT_PUBLIC_ADSENSE_SLOT_*` | slot ids | unset | unset |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` / `NEXT_PUBLIC_GA_MEASUREMENT_ID` | set | unset | unset |

> Leaving the AdSense client unset on Preview is the belt-and-braces guard
> against serving real ads (and triggering invalid-traffic flags) from staging.

After AdSense approval, fill `public/ads.txt` with your publisher line.

## Promotion & rollback

- Merge `feature/* → develop` → staging preview updates. Verify.
- Merge `develop → main` → production deploy.
- **Instant rollback:** Vercel → Deployments → pick the last good production
  deployment → **Promote to Production** (or "Rollback"). No rebuild needed.

## CI relationship

GitHub Actions (`.github/workflows/ci.yml`) gates merges; Vercel handles the
actual deploys. A merge to `main` only happens after CI is green (see
`docs/CONTRIBUTING.md` for the required branch-protection checks), so production
never receives unverified code.
