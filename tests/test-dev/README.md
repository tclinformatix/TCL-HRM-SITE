# Refactor Architecture Tests (`tests/test-dev`)

Playwright E2E specs verifying modules built on the refactored core architecture live in this directory.

## Structure & Conventions

- Place Playwright specs here as `*.spec.js` (picked up automatically by `playwright.config.js` since `testDir` is `./tests`).
- Reuse shared auth and helpers from `../helpers/` (`auth.js`, `session.js`, etc.).
- Keep Vitest unit/contract tests co-located under `src/**/__tests__/*.test.{js,jsx}` — `vitest.config.mjs` only includes `src/**/*.test.{js,jsx}`.

## Running

```bash
# Run all specs in test-dev
npx playwright test tests/test-dev

# Run a single spec on Desktop viewport
npx playwright test tests/test-dev/<feature>.spec.js --project=Desktop-1920x1080
```
