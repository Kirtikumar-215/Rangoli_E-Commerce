# RANGOLI — Phase 6 Test Report

## Exact Final Verification Results

| Command | Result | Details |
| --- | :---: | --- |
| `npm run assets:validate` | **PASS** | Exit `0` (`0` `.glb` files in `public/models/` — awaiting client Blender exports) |
| `npm run lint` (`eslint .`) | **PASS** | `0` errors, `0` warnings |
| `npm run typecheck` (`tsc --noEmit`) | **PASS** | Exit `0` |
| `npm run test` (`vitest run`) | **PASS** | `8/8` test files, `43/43` tests passed (`5.94s`) |
| `npm run build` (`next build`) | **PASS** | Exit `0`, Turbopack, `22` routes compiled cleanly |
| `npm run test:e2e` (`playwright test`) | **PASS** | `39` passed, `1` skipped (desktop-only MegaMenu test on mobile project), `0` failed (`28.1s`) |

## Phase 6 Unit Tests (`tests/unit/phase6-3d-pipeline.test.tsx` — 7 tests)
- Immutable storage naming & desktop/mobile budgets (`8 MB` / `3.5 MB`)
- Valid synthetic GLB 2.0 binary header, triangle count, Draco/KTX2/sheen detection
- Rejection of corrupted magic bytes, external unsafe URIs, and oversized mobile GLBs
- `resolveProduct3DAsset` (`has3D: false` → `null`, missing URL → `pending_client_glb`, valid URL → `ready`, `supportsClothPhysics: false`), `isValidModelUrl` XSS/HTTP rejection, camera & lighting presets
- `scripts/validate-3d-assets.mjs` CLI clean exit on empty `public/models/`
- `ViewerErrorBoundary` renders 2D fallback cleanly on thrown error
- `Progressive3DViewer` stays 2D on initial render and falls back gracefully without WebGL 2

## Phase 6 Playwright E2E Tests (`tests/e2e/phase6-3d-experience.spec.ts` — 2 × desktop/mobile)
- Zero network requests matching `three`, `react-three`, `drei`, or `.glb` across `/`, `/shop`, `/cart`, `/checkout`, and 2D-only PDP (`/product/sample-ivory-gold-raw-silk`)
- 3D-enabled PDP (`/product/sample-burgundy-zari-silk`) renders `Progressive3DViewer` + `Awaiting Client GLB`, handles capability check cleanly, preserves enabled `Add to Shopping Bag`, zero horizontal overflow across `360`–`1920` px, zero console errors, screenshots saved.

## Tests NOT Executed (External Assets Absent)
- Real textured client `.glb` saree orbit/zoom/lighting visual QA (awaiting client Blender-exported GLB files).
- Live iOS Safari ASTC / Android KTX2 hardware GPU transcoding tests (requires real physical devices + KTX2 `.glb` files).
