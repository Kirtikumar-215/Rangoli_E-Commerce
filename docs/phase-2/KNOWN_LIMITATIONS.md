# Known Limitations & Replacement Tracker — Phase 2

**Last Updated:** 2026-12-19

---

## 1. Temporary Visual Assets (Must Replace with Genuine Client Photography)

All 13 image files currently under `public/images/` are **temporary AI-generated editorial previews** created solely to validate layout, aspect ratio, color harmony, and responsive crops during Phase 2. None represent real RANGOLI SKU stock.

| File | Current Usage | Replacement Requirement |
| :--- | :--- | :--- |
| `public/images/banners/hero-editorial-desktop.jpg` | Homepage Hero (`16:9`) | Replace with client hero campaign shoot (desktop `16:9` + dedicated mobile `4:5` art direction) |
| `public/images/banners/craft-atelier.jpg` | Brand Story & Collections Card 2 (`4:3`) | Replace with authentic client loom/weaver/atelier photograph |
| `public/images/banners/store-experience.jpg` | Store Experience & `/visit-store` (`16:9`) | Replace with genuine photograph of RANGOLI's physical retail store |
| `public/images/collections/cat-silk.jpg` | Category: Silk Sarees (`3:4`) | Replace with client-approved silk saree photograph |
| `public/images/collections/cat-cotton.jpg` | Category: Cotton Sarees (`3:4`) | Replace with client-approved cotton saree photograph |
| `public/images/collections/cat-designer.jpg` | Category: Designer Sarees (`3:4`) | Replace with client-approved designer saree photograph |
| `public/images/collections/cat-bridal.jpg` | Category: Bridal Sarees (`3:4`) | Replace with client-approved bridal saree photograph |
| `public/images/collections/cat-party.jpg` | Category: Party Wear (`3:4`) | Replace with client-approved party-wear saree photograph |
| `public/images/collections/col-heirloom-edit.jpg` | Collection 1 + **temporary 3D teaser poster** (`4:3`) | Replace with genuine collection shoot + matched Phase 6 3D fallback poster (`three-d-teaser` generation hit HTTP 429 quota) |
| `public/images/products/sample-01-burgundy.jpg` | Sample Product 1 + **temporary Category: Traditional Sarees** (`3:4`) | Replace with genuine SKU photo + dedicated Traditional category photo (`cat-traditional` generation hit HTTP 429 quota) |
| `public/images/products/sample-02-ivory-gold.jpg` | Sample Product 2 (`3:4`) | Replace with genuine SKU photo |
| `public/images/products/sample-03-peacock-teal.jpg` | Sample Product 3 (`3:4`) | Replace with genuine SKU photo |
| `public/images/products/sample-04-blush-tissue.jpg` | Sample Product 4 (`3:4`) | Replace with genuine SKU photo |

> Image generation quota (`HTTP 429 RESOURCE_EXHAUSTED`) paused generation after 13 unique images; reusing `sample-01-burgundy.jpg` and `col-heirloom-edit.jpg` avoided broken images or unlicensed external stock URLs.

---

## 2. Functional & Scope Limitations (By Design for Phase 2)
- **No Backend / Database:** Supabase is not connected yet (Phase 3).
- **No Authentication:** `/account` and `/admin` are preview shells without real auth, RBAC, or MFA (Phases 3 & 6).
- **No Payments / Checkout:** `/cart` and `/checkout` are layout shells; Razorpay is not wired yet (Phase 5).
- **No Live Inventory:** All product prices and sample badges are illustrative (`src/constants/preview-catalog.ts`).
- **No Custom 3D Saree `.glb` Assets:** `Progressive3DViewer` verifies WebGL 2 capability and demonstrates the lazy-load + 2D fallback flow without faking a static image as an interactive 3D model. Real Blender-authored `.glb` assets arrive in Phase 6 (`where.exe blender` confirmed Blender is not installed locally yet).
- **Newsletter Form:** Presentational only — validates input and explicitly states nothing was transmitted or stored.
- **No Real Legal/Store Info:** Address, hours, phone, email, GSTIN, grievance officer, policies, and social profiles remain unfabricated placeholders (`Q-01`–`Q-17`).
- **SEO Indexing Disabled:** `robots` metadata defaults to `noindex, nofollow` during Phase 2 preview builds so preview pages never leak to search engines.

---

## 3. Environment & Tooling Notes
- Local machine runs **Node `v26.12.1`** while `package.json` enforces `"engines": { "node": ">=24.15.0 <25" }` (matching Phase 1.1's reproducible Node 24 LTS pin). This produces a harmless `EBADENGINE` npm warning until `fnm` or `nvm-windows` is installed locally to switch to Node 24.
- `npm install` logged 3 non-blocking `ERESOLVE overriding peer dependency` notices from transitive sub-trees; zero `--force` or `--legacy-peer-deps` flags were used, and `npm audit` reported `0 vulnerabilities`.
- Local Git repository has not been committed yet unless explicitly initialized/approved (Phase 2 preserves clean file state).
- `vitest` jsdom tests print `Not implemented: HTMLCanvasElement's getContext()` when verifying the no-WebGL fallback path (expected in jsdom without `@napi-rs/canvas`, and actually exercises the graceful fallback!).
