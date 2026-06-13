/**
 * Lighthouse CI budgets — Core Web Vitals are a hard gate.
 *
 * Runs against the three production tool pages WITH ad slots present. Build with
 * `NEXT_PUBLIC_ADS_FILLER=1 npm run build` first so each ad slot paints a filler
 * of its reserved size, exercising CLS exactly as a real ad would (without
 * serving live ads). The reserved-height boxes mean a correctly-built page
 * should measure CLS ≈ 0.
 */
module.exports = {
  ci: {
    collect: {
      startServerCommand: "npx next start -p 3110",
      startServerReadyPattern: "Ready in|started server|Local:",
      startServerReadyTimeout: 60000,
      url: [
        "http://localhost:3110/heic-to-jpg",
        "http://localhost:3110/svg-to-png",
        "http://localhost:3110/pdf-to-png",
      ],
      // Median of 3 runs to smooth out per-run noise.
      numberOfRuns: 3,
      settings: {
        // Desktop preset (1x CPU) gives a STABLE, reproducible gate. Lighthouse's
        // mobile preset applies a 4x CPU throttle whose effect scales with the
        // host CPU, so on shared CI runners TBT/perf-score swing wildly and the
        // gate becomes flaky rather than meaningful. CLS — the ad-slot risk this
        // gate exists to catch — is identical on both and stays ~0. Mobile field
        // performance is monitored separately via CrUX/Search Console.
        preset: "desktop",
        // headless=new works in CI; --no-sandbox is required in many CI images.
        chromeFlags: "--no-sandbox --headless=new",
      },
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.9 }],
        "largest-contentful-paint": ["error", { maxNumericValue: 2500 }],
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.1 }],
        // TBT is the lab proxy for INP.
        "total-blocking-time": ["warn", { maxNumericValue: 350 }],
      },
    },
    upload: {
      target: "filesystem",
      outputDir: ".lighthouseci",
    },
  },
};
