# Test Report — RANGOLI (Phase 2)

**Last Updated:** 2026-12-19  
**Environment:** Windows, local `Node v26.12.1` (target pin `Node 24 LTS` in `.nvmrc`/`.node-version`/`engines.node`), `npm 11.20.0`, Playwright cached Chromium

---

## 1. Execution Summary

| Check | Command | Exit Code | Result |
| :--- | :--- | :---: | :--- |
| **Dependency Install** | `npm install` (no `--force` / `--legacy-peer-deps`) | `0` | Added 499 packages, audited 506, **`0 vulnerabilities`** (`package-lock.json` generated) |
| **ESLint 10** | `npm run lint` | `0` | **0 errors, 0 warnings** *(after fixing 2 React 19 `set-state-in-effect` errors & 5 warnings)* |
| **TypeScript 6.0.3** | `npm run typecheck` | `0` | Strict mode + `noUncheckedIndexedAccess` passed cleanly |
| **Vitest 5.1.2 (Unit)** | `npm run test` | `0` | **2/2 test files passed, 7/7 tests passed** |
| **Production Build** | `npm run build` | `0` | Next.js `16.5.3` Turbopack compiled cleanly, **18/18 static/SSG routes** generated |
| **Playwright E2E** | `npm run test:e2e` | `0` | **14/14 tests passed** (`chromium-desktop` + `chromium-mobile`) |

---

## 2. Issues Found During Testing & Fixed
1. **ESLint React 19 `react-hooks/set-state-in-effect` (2 errors):**
   - `progressive-3d-viewer.tsx`: Replaced `useEffect(() => setSaveData(...))` with hydration-safe `useSyncExternalStore`.
   - `quick-view-modal.tsx`: Replaced `useEffect` reset boolean with derived state (`addedForId === product?.id`).
   - Also upgraded `use-reduced-motion.ts` to `useSyncExternalStore`.
2. **ESLint Unused Vars (5 warnings):** Cleaned `src/proxy.ts` and `tests/unit/setup.ts` → now **0 warnings**.
3. **Vite Native Config Notice:** Renamed `vitest.config.ts` → `vitest.config.mts` to eliminate future Vite ESM warning cleanly.
4. **Playwright Lazy-Image Test Timing (2 initial failures):**
   - First run jumped directly to bottom with `window.scrollTo(0, scrollHeight)` + `400ms`, leaving middle lazy images undecoded.
   - Updated test to scroll incrementally across the entire document and await every `img.load` / `img.error` event — **all homepage images decoded cleanly (`brokenImages: []`)**.
5. **Mobile Hero Contrast & Wordmark Centering:** Caught via visual screenshot review (`mobile-390-hero.png`), fixed in `hero-section.tsx` and `header.tsx`, rebuilt & re-verified.

---

## 3. Scope of Automated Tests
- **Unit (`tests/unit/`):**
  - `money.test.ts`: INR lakh/crore grouping, decimal formatting, non-finite error guard, discount percentage edge cases.
  - `components.test.tsx`: `PriceDisplay`, `ProductCard` wishlist toggle & quick-view trigger, `Progressive3DViewer` no-WebGL fallback.
- **E2E (`tests/e2e/storefront.spec.ts`):**
  - Homepage core sections + zero console/page errors.
  - Horizontal overflow check across **all 8 widths**: `360, 390, 430, 768, 1024, 1280, 1440, 1920 px`.
  - Mobile navigation drawer open & `Escape` close.
  - All 11 internal routes respond HTTP `200`.
  - 3D teaser capability check & graceful 2D fallback.
  - All homepage images load & decode cleanly.
  - Full-page & hero screenshot captures (desktop `1440px` + mobile `390px`).

---

## 4. Not Tested Yet (Later Phases)
- Database/RLS negative tests & concurrency race tests (Phase 3).
- Razorpay test-mode payment & webhook HMAC tests (Phase 5).
- Full `@axe-core/playwright` WCAG 2.1 AA automated audit & Lighthouse CI (Phase 7).
- Physical Android/iOS Safari WebGL 2 GLB rendering tests (Phase 6/7).
