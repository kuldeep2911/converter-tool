/**
 * Pre-commit checks on staged files (run by husky → lint-staged).
 *
 * - ESLint --fix on staged TS/TSX files (auto-fixes + re-stages).
 * - A project-wide `tsc --noEmit` type-check (TypeScript needs full project
 *   context, so it ignores the per-file list and runs once).
 *
 * This catches obvious breakage before it is ever pushed; CI re-runs the full
 * suite as the authoritative gate.
 */
module.exports = {
  // Quote each path so file/project paths containing spaces are handled correctly.
  "*.{ts,tsx}": (stagedFiles) => [
    `eslint --fix ${stagedFiles.map((f) => `"${f}"`).join(" ")}`,
    "tsc --noEmit",
  ],
};
