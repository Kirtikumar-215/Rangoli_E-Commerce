# RANGOLI — Phase 4 Test Report

## Summary of Executed Checks (Exact Results)

| Command | Result | Details |
| --- | --- | --- |
| `npm run lint` (`eslint .`) | **PASS** | `0` errors, `0` warnings |
| `npm run typecheck` (`tsc --noEmit`) | **PASS** | Exit `0` |
| `npm run test` (`vitest run`) | **PASS** | `5/5` test files, `25/25` tests passed (`4.25s`) |
| `npm run build` (`next build`) | **PASS** | Exit `0`, Turbopack, `18` routes compiled cleanly |
| `npm run test:e2e` (`playwright test`) | **PASS** | `29` passed, `1` skipped (desktop-only MegaMenu test on mobile project), `0` failed (`25.2s`) |

## Vitest Breakdown (`25/25`)
- `tests/unit/money.test.ts` — 4 tests
- `tests/unit/validation-phase3.test.ts` — 5 tests
- `tests/unit/commerce-phase4.test.ts` — 8 tests (1-of-1 cap, OOS block, server totals/savings, merge deduplication, SKU/facet/sort/pagination adapter, Zod 400 + price-tampering override on `/api/cart/revalidate`, unauth Server Action rejections, Zustand caps)
- `tests/unit/components.test.tsx` — 3 tests (PriceDisplay, ProductCard wishlist + quick view, Progressive3DViewer 2D fallback)
- `tests/unit/database-rls-inventory.test.ts` — 5 tests (real embedded PostgreSQL via PGlite)

## Playwright E2E Breakdown (`29 passed, 1 skipped`)
- `tests/e2e/phase4-shopping.spec.ts` (desktop + mobile): catalogue preview banner/sort/pagination/SKU search/clear-all, `/collections/heirloom-edit`, PDP gallery zoom/variant switch/1-of-1/OOS, Cart Drawer/qty/reload persistence/`/cart`, `/wishlist` + desktop `SearchOverlay`, 6-viewport overflow + screenshots, zero Three.js requests on `/shop`.
- `tests/e2e/storefront.spec.ts` (desktop + mobile): homepage sections & zero console errors, 8-viewport overflow, mobile drawer Escape, 11 primary routes HTTP 200, 3D teaser 2D fallback, all homepage images loaded, desktop Shop MegaMenu hover+click regression test, homepage screenshots.

## Deferred Cloud Tests
Tests requiring a live authorized Supabase project (`ap-south-1`, `Q-15`) were **not** executed and are documented in `SUPABASE_INTEGRATION_REPORT.md`.

## Minor Non-Blocking Runtime Warnings
- `Node v26.12.1` emits harmless `ExperimentalWarning: localStorage is not available because --localstorage-file was not provided` during SSR static generation/Next server boot because Node 26 exposes an experimental global stub without file backing; browser `localStorage` works cleanly (verified by reload persistence E2E). Target runtime pin remains Node 24 LTS.
- jsdom emits `HTMLCanvasElement's getContext()` notice during WebGL fallback unit tests (expected; verifies clean fallback when WebGL 2 is absent).
