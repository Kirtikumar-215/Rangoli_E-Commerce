# Non-Functional Requirements — RANGOLI

**Phase:** 1 of 8  
**Last Updated:** 2026-12-19 (Revised in Phase 1.1 Technical Verification)  
**Classification:** Targets below are `[RECOMMENDATION]` industry benchmarks tailored for Indian premium mobile-first ecommerce + selective 3D, to be validated in Phase 7 testing.

---

## 1. Performance & Core Web Vitals

| Metric | Target (Mobile 4G / Throttled) | Target (Desktop Broadband) | Notes |
| :--- | :--- | :--- | :--- |
| **LCP (Largest Contentful Paint)** | ≤ 2.5 s | ≤ 1.8 s | Hero/PDP uses 2D high-priority AVIF/WebP image, never blocked by 3D canvas |
| **INP (Interaction to Next Paint)** | ≤ 200 ms | ≤ 100 ms | Keep Three.js & GSAP off critical input handlers |
| **CLS (Cumulative Layout Shift)** | ≤ 0.1 | ≤ 0.05 | Explicit aspect-ratio containers for saree images & 3D canvas |
| **TTFB (Time to First Byte)** | ≤ 600 ms (edge-cached public pages) | ≤ 350 ms | ISR/CDN caching on Vercel; region-matched Supabase |
| **Initial JS Bundle (non-3D routes)** | ≤ 220 KB gzipped | ≤ 220 KB gzipped | R3F/Three/Drei strictly code-split & dynamically imported |
| **3D PDP Incremental Download** | ≤ 3.5 MB GLB + textures (mobile LOD) | ≤ 8 MB GLB + textures (desktop LOD) | Lazy-loaded after interaction/viewport entry; see [ASSET_PIPELINE.md](../3d/ASSET_PIPELINE.md) |
| **3D Frame Rate** | ≥ 30 FPS (mid-range Android/iOS) | ≥ 60 FPS | Dynamic DPR clamping `[1, 1.5]` mobile, `[1, 2]` desktop |

---

## 2. Availability, Reliability & Consistency

- **Uptime Target:** 99.9% monthly target for storefront & checkout (inherits Vercel + Supabase Pro SLA — `[RECOMMENDATION]`: use paid Supabase Pro tier before production launch to avoid project pausing & enable automated backups/PITR).
- **Strong Transactional Integrity:** Order creation, stock reservation, stock movement ledger writes, coupon redemptions, and payment state transitions **must** run atomically in PostgreSQL transactions with row-level locks.
- **Idempotency:** Checkout creation, payment webhook ingestion, and stock transfer/import endpoints must safely handle retries without duplicating orders, deductions, or refunds.
- **Degraded-Mode Resilience:**
  - WebGL/3D unavailable → full 2D gallery works seamlessly (`[CONFIRMED]`).
  - Email/SMS provider outage → order still completes; notification queued for retry.
  - Courier API outage → order still confirmed; manual tracking fallback in Admin.
- **Backup & Recovery (`[RECOMMENDATION]`):** Daily automated Supabase backups + Point-in-Time Recovery (PITR) for production; RPO ≤ 15 min (PITR) / 24 h (standard), RTO ≤ 4 h. Quarterly restore drill before major festive sale peaks.

---

## 3. Scalability & Regional Latency

- **Primary Region:** India — deploy Vercel Serverless Functions & Supabase PostgreSQL in **Mumbai (`bom1` / `ap-south-1`)** to minimize round-trip latency for Indian shoppers and Razorpay API calls (`[RECOMMENDATION]`).
- **Traffic Bursts:** Support seasonal Diwali/wedding-sale spikes (e.g., 5–10× normal baseline concurrency) via CDN caching of catalogue/PDP shell, Supabase connection pooling (Supavisor transaction pooler), and indexed queries.
- **Asset Delivery:** Serve immutable optimized images and `.glb` files with long-lived cache headers (`Cache-Control: public, max-age=31536000, immutable`) via versioned object keys.

---

## 4. Security & Privacy

- **Zero Public PII Exposure:** All customer, address, order, payment, cart, wishlist, and audit tables enforce strict Supabase RLS (`[CONFIRMED]`).
- **Transport & Headers:** HTTPS/TLS 1.3 enforced; HSTS, strict CSP (allowing Razorpay Checkout, Supabase Storage, WebGL WASM decoders), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.
- **PCI-DSS Scope Reduction:** Card/UPI/bank credentials are **never** handled by RANGOLI servers — collected exclusively by Razorpay Checkout.
- **Data Privacy (India DPDP Act 2023):** Explicit consent capture, purpose limitation, clear privacy notice, grievance officer disclosure, breach notification workflow, data export/erasure tooling (respecting statutory tax invoice retention).
- **Full Security Controls:** Detailed in [SECURITY_ARCHITECTURE.md](../architecture/SECURITY_ARCHITECTURE.md).

---

## 5. Accessibility (WCAG 2.1 AA)

- Color contrast ≥ 4.5:1 for normal text and ≥ 3:1 for large text/UI icons (critical with gold/ivory/maroon luxury palettes!).
- Full keyboard navigation across menus, filters, gallery, cart drawer, checkout, and admin tables; visible focus rings.
- Screen-reader labels (`aria-*`), semantic landmarks, accessible form error descriptions.
- `prefers-reduced-motion: reduce` disables non-essential parallax/GSAP motion and auto-rotating 3D drape animation.
- 3D viewer always paired with descriptive alt-texted 2D photographs and keyboard-accessible camera preset buttons.

---

## 6. SEO, Discoverability & Localization

- Server-rendered HTML for all public storefront pages (Next.js App Router RSC).
- Unique `<title>`, `<meta name="description">`, canonical URLs, OpenGraph/Twitter cards, XML sitemap (`/sitemap.xml`), `robots.txt`.
- Schema.org JSON-LD: `Organization`, `Store` (physical retail store once confirmed), `BreadcrumbList`, `Product` + `Offer` (`priceCurrency: "INR"`).
- **Currency Formatting:** Strictly `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })` (Indian lakh/crore grouping: `₹1,25,000`).
- **Language:** English (India) for v1 (`[ASSUMPTION]`); confirm whether regional language UI (Hindi/Tamil/Telugu/etc.) is required `[PENDING CLIENT INPUT]`.

---

## 7. Maintainability, Observability & Browser Support

- **Browser Support Matrix:**
  - Last 2 major versions of Chrome (desktop + Android), Safari (macOS + iOS 16+), Edge, Firefox.
  - WebGL 2.0 required for enhanced 3D; graceful 2D fallback for WebGL 1.0/disabled/software renderers (`SwiftShader`) or low-memory devices.
- **Code Quality:** Strict TypeScript (`strict: true`), ESLint, Prettier, Zod schema validation shared across client/server boundaries, CI gates running typecheck + lint + Vitest + Playwright smoke tests.
- **Observability:** Structured JSON server logs (zero PII/secrets), error tracking (e.g., Sentry `[RECOMMENDATION]`), Vercel Analytics / Web Vitals monitoring, payment webhook failure alerting.
- **Runtime Requirement:** Pin **Node.js 24 LTS** (`engines.node: ">=24.15.0 <25"`, required minimum `24.15.0` by `jsdom@31.3.0`; Maintenance LTS through **2028-04-30**; Vercel-supported). Verified alternative: **Node.js 26 Active LTS** (`26.x`, EOL **2029-04-30**, Vercel default, matches local `v26.12.1`).
