# RANGOLI — Phase 6 Performance Report

## Measured Production Build Chunks (`.next/static/chunks/`)

Measured directly from the Phase 6 `next build` output (raw uncompressed JS):

| Chunk | Size (KB) | Role |
| --- | :---: | --- |
| `3tqd6gaz7szhi.js` | `1059.9 KB` | Isolated lazy-loaded 3D chunk (`three` / `@react-three/fiber` / `@react-three/drei`) |
| `12g4414_g8sw9.js` | `223.9 KB` | Shared framework chunk |
| `1ib9wa53olj9k.js` | `166.9 KB` | Shared runtime chunk |
| `20-y7frjv5yfo.js` | `131.0 KB` | Shared application chunk |
| `42dlvq6k7qt5f.js` | `112.7 KB` | Shared chunk |
| `0cz1d0mv5g_q7.js` | `110.0 KB` | Shared chunk |
| `0habuek3qvre8.js` | `52.3 KB` | Route chunk |
| `18n7tjas2xxia.js` | `41.9 KB` | Route chunk |

*(Real-user Core Web Vitals / Lighthouse scores are not claimed here without live staging hosting & real devices.)*

## Verified Lazy-Loading Isolation (Playwright Network Monitor)
- **0** network requests matching `three`, `react-three`, `drei`, or `.glb` across:
  - `/` (Homepage)
  - `/shop` (Catalogue)
  - `/cart` (Shopping Bag)
  - `/checkout` (Checkout)
  - `/product/sample-ivory-gold-raw-silk` (2D-only PDP)

## Runtime Efficiency Inside `SareeStage`
- **`frameloop="demand"`:** Zero idle GPU frames rendered when camera is settled and auto-rotate is off (default).
- **Procedural `<Environment resolution={256} frames={1}>`:** Zero heavy external `.hdr` fetch.
- **Baked `<ContactShadows frames={1} />`:** Shadow blur computed once instead of every frame.
- **Strict GPU Disposal:** `disposeObjectResources()` cleans geometries, materials, and texture maps on unmount.
- **Mobile LOD Selection:** Selects `mobileModelUrl` (`<= 3.5 MB` target) on viewports `< 768px`.
- **Save-Data Detection:** Surfaces `Data Saver Detected` badge before user downloads any 3D asset.
- **WASM Headers:** `next.config.ts` serves `/models/:path*.wasm` and `/decoders/:path*.wasm` with `application/wasm` and 1-year immutable caching.
