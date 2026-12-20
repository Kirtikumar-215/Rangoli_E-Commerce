# RANGOLI — Phase 7 Performance Report

## Measured Build Chunks (Phase 6/7 Turbopack Output)
Largest JS chunks in `.next/static/chunks/` (raw uncompressed):
- `3tqd6gaz7szhi.js` — `1059.9 KB` (isolated lazy-loaded Three.js / R3F / Drei chunk — **never requested** on `/`, `/shop`, `/cart`, `/checkout`, or 2D-only PDPs)
- `12g4414_g8sw9.js` — `223.9 KB`
- `1ib9wa53olj9k.js` — `166.9 KB`
- `20-y7frjv5yfo.js` — `131.0 KB`
- `42dlvq6k7qt5f.js` — `112.7 KB`
- `0cz1d0mv5g_q7.js` — `110.0 KB`

*(No fabricated Lighthouse scores or production RUM Core Web Vitals are reported — measure on live Vercel staging with real devices in Phase 8.)*

## Optimizations Verified
- Next.js `image` optimization configured for `AVIF`/`WebP` (`qualities: [75, 85, 90]`).
- `Cormorant Garamond` + `Plus Jakarta Sans` loaded via `next/font/google` with `display: 'swap'`.
- `frameloop="demand"`, single-frame baked `<ContactShadows frames={1} />`, procedural `<Environment frames={1}>`, and strict GPU resource disposal inside `SareeStage`.
- Immutable 1-year `Cache-Control` headers for `/models/:path*.wasm` and `/decoders/:path*.wasm`.
- Static prerendering for marketing/info/cart/collections shell routes; dynamic SSR only where cookies/searchParams require it (`23` total routes built cleanly).
