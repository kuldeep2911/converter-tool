import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/**
 * Vitest configuration for ConverterHub.
 *
 * - The default `node` environment is sufficient for the registry/SEO unit
 *   tests in this step (pure logic, no DOM). Later steps that need a DOM
 *   (e.g. Canvas-based SVG conversion) can opt into `jsdom` per-file via the
 *   `// @vitest-environment jsdom` pragma without changing this global default.
 * - The `@/*` path alias mirrors `tsconfig.json` so tests import modules with
 *   the same specifiers as application code.
 */
export default defineConfig({
  // Use React's automatic JSX runtime so test/component files don't need an
  // explicit `import React` (matches the Next.js/SWC transform).
  esbuild: {
    jsx: "automatic",
    jsxImportSource: "react",
  },
  test: {
    globals: true,
    environment: "node",
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    // Playwright e2e specs live in src/e2e and use the Playwright runner, not Vitest.
    exclude: ["src/e2e/**", "node_modules/**"],
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
