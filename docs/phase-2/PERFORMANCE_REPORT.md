# Performance Report — RANGOLI (Phase 2)

**Last Updated:** 2026-12-19  
**Build Tool:** Next.js `16.5.3` (Turbopack)

---

## 1. Measured Bundle & Code-Split Results

| Metric | Measured Value | Target / Status |
| :--- | :--- | :--- |
| **Static/SSG Routes Prerendered** | `18 / 18` in `~1.0 s` | ✅ Fast edge-cacheable HTML |
| **Homepage HTML references Three.js chunk?** | **`False`** (`300_p8ik4zl0f.js` excluded!) | ✅ Zero Three.js on initial homepage render |
| **Lazy 3D Chunk (`300_p8ik4zl0f.js`)** | `1,057.5 KB` raw (single isolated split chunk) | ✅ Loaded ONLY when `modelUrl` provided + WebGL 2 activated |
| **All Other Non-3D JS Chunks on Disk (25 chunks incl. all routes)** | `981.7 KB` raw / `327.5 KB` gzipped | ℹ️ Sum across **all** routes on disk (per-route initial load is significantly smaller — verify exact Lighthouse/route payload in Phase 7) |
| **Global CSS (`0m88mq3bgkamh.css`)** | `48.7 KB` raw | ✅ Clean Tailwind v4 output |
| **Images Format Config** | `['image/avif', 'image/webp']`, `qualities: [75, 85, 90]` | ✅ Next.js automatic optimization active |

---

## 2. Optimizations Implemented in Phase 2
1. **Priority LCP Hero Image:** `HeroSection` uses `next/image` with `priority`, `sizes="100vw"`, `quality={85}`, never blocked by WebGL/Three.js.
2. **Below-the-Fold Lazy Loading:** All category, collection, product, craft, store, and 3D teaser images lazy-load automatically with explicit aspect-ratio containers (`aspect-[3/4]`, `aspect-[4/3]`, `aspect-[16/10]`) preventing CLS.
3. **Font Optimization:** `Cormorant Garamond` and `Plus Jakarta Sans` loaded via `next/font/google` with `display: 'swap'` and CSS variables (zero external render-blocking `<link>` tags).
4. **Server Component Majority:** Layout, footer, category/collection grids, New Arrivals wrapper, Brand Story wrapper, and Store Experience stay Server Components.
5. **Dynamic 3D Boundary:** `SareeStage` loaded via `next/dynamic(..., { ssr: false })` inside `Progressive3DViewer` — zero Three.js downloads on homepage or without explicit activation.
6. **Hardware-Friendly 3D Defaults:** `frameloop="demand"`, `dpr={[1, 1.5]}`, procedural `<Lightformer />` environment (no multi-MB HDRI fetch), and `<ContactShadows frames={1} />`.

---

## 3. Not Yet Measured (Scheduled for Phase 7)
- Real-world Lighthouse CI scores (LCP, INP, CLS, TTFB) against deployed Vercel Mumbai (`bom1`) staging URL.
- Throttled 4G Indian mobile network waterfall & live GLB asset frame-rate profiling (pending Phase 6 Blender assets).
