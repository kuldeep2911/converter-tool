# Contributing to ConverterHub

## Branch model

A half-built feature must never reach production. Work flows through three tiers:

| Branch | Role | Deploys to | Direct pushes |
|--------|------|------------|---------------|
| `main` | **Production** | Production (Vercel, live ads) | ❌ never — PR only |
| `develop` | **Staging** | Staging (Vercel, ads disabled) | ❌ PR only |
| `feature/*`, `fix/*`, `experiment/*` | Work in progress | Vercel preview (ads disabled) | ✅ your own branch |

Promotion path:

```
feature/* ──PR──▶ develop ──PR──▶ main
  (preview)        (staging)       (production)
```

1. Branch off `develop`: `git checkout -b feature/my-thing`.
2. Open a PR into `develop`. CI runs every gate; a Vercel preview is created.
3. After review + green CI, merge to `develop` → auto-deploys to staging.
4. Verify on staging, then open a PR `develop → main`. Green CI → merge →
   production deploy.

Because `main` only ever receives code promoted through `develop` with passing
CI, incomplete work cannot crash production.

## CI gates (run on every PR — see `.github/workflows/ci.yml`)

- `npm run lint` — ESLint
- `npm run type-check` — `tsc --noEmit` (strict, no `any`)
- `npm run test -- --run` — Vitest unit/integration
- `npm run build` — full production build (catches WASM/import errors)
- `npm audit --omit=dev --audit-level=high` — production dependency security
- `npm run test:e2e` — Playwright e2e (security headers, consent, conversion)
- `npx lhci autorun` — Lighthouse budgets (LCP < 2.5s, CLS < 0.1, perf ≥ 0.9)
  measured **with ad slots present**

## Required GitHub branch-protection settings

Enable these in **Settings → Branches → Branch protection rules** for BOTH
`main` and `develop`:

- ✅ **Require a pull request before merging**
  - Require at least **1 approval** (recommended)
  - Dismiss stale approvals on new commits (recommended)
- ✅ **Require status checks to pass before merging**
  - Require branches to be **up to date** before merging
  - Required checks (select after the first CI run so they appear):
    - `Lint · Types · Unit · Build · Audit`
    - `E2E (Playwright)`
    - `Lighthouse CI (Core Web Vitals)`
- ✅ **Require conversation resolution before merging** (recommended)
- ✅ **Do not allow bypassing the above settings** (apply to admins too)
- ✅ **Restrict force pushes** (no force-push)
- ✅ **Restrict deletions** (no branch deletion)

> The required-check names must match the job `name:` values in `ci.yml`. They
> only appear in the dropdown after CI has run at least once on a PR.

## Commit / PR conventions

- Keep PRs focused; one feature/fix per PR.
- Write a clear PR description: what changed and how it was verified.
- All new code is fully typed and tested; no `TODO`/stub/placeholder in merged code.
