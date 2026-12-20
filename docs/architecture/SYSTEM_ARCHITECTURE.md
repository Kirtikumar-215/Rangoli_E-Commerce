# System Architecture — RANGOLI

**Phase:** 1 of 8  
**Last Updated:** 2026-12-19 (Revised in Phase 1.1 Technical Verification)  
**Verification Date:** Live npm registry `dist-tags`, `peerDependencies`, `engines`, and official docs verified on `2026-12-19`

---

## 1. Architecture Overview

RANGOLI uses a **modular monolith** architecture built on **Next.js 16 (App Router)** deployed on **Vercel (`bom1` / Mumbai)** backed by **Supabase (`ap-south-1` / Mumbai)** for PostgreSQL, Authentication, and Object Storage (`[RECOMMENDATION]`). This eliminates unnecessary microservices overhead while maintaining strict security boundaries, transactional database integrity, fast Indian regional latency, and progressive 3D enhancement.

```mermaid
flowchart TB
  subgraph Clients["Client Layer"]
    WebUser["Customer Browser (Desktop / Mobile Web)"]
    StoreStaff["Physical Store Staff / Admin Browser"]
  end

  subgraph Edge["Vercel Edge & CDN (bom1 / Mumbai)"]
    CDN["Global CDN Cache (Static, ISR, Assets)"]
    Proxy["Next.js 16 proxy.ts (Headers, Session Refresh, Route Guards)"]
  end

  subgraph App["Next.js 16 App Router (Node.js 24 LTS Runtime)"]
    RSC["Server Components (SSR / ISR Storefront & PDP)"]
    ClientUI["Client Components (Motion, GSAP, Cart, Checkout)"]
    Viewer3D["Lazy 3D Module (R3F v9, Drei v10, Three.js)"]
    API["Route Handlers & Server Actions (Zod-Validated)"]
    WebhookAPI["Razorpay Webhook Route (Raw Body HMAC)"]
    AdminUI["Role-Protected Admin Console (/admin)"]
  end

  subgraph Supabase["Supabase Platform (ap-south-1 / Mumbai)"]
    Auth["Supabase Auth (JWT, Sessions, MFA for Admins)"]
    PG["PostgreSQL + RLS + Atomic RPCs + tsvector Search"]
    Storage["Supabase Storage (Genuine Photos, Draco+KTX2 GLBs, Posters)"]
  end

  subgraph External["External Services"]
    Razorpay["Razorpay Gateway (INR: UPI, Cards, Netbanking)"]
    Email["Email Provider (Resend - Order / Alert Emails)"]
    Courier["Courier / Shipping Adapter (Shiprocket / TBD)"]
    SMS["Optional SMS / WhatsApp (TBD - Client Input)"]
    POS["Physical Store POS (Unconfirmed - Future Adapter)"]
  end

  subgraph Pipeline["Offline 3D Asset Pipeline"]
    Blender["Blender 4.5 / 5.2 LTS (Drape, PBR, Bake)"]
    GLTF["gltf-transform CLI (Draco + KTX2 / Basis)"]
  end

  WebUser --> CDN
  StoreStaff --> CDN
  CDN --> Proxy
  Proxy --> RSC
  Proxy --> API
  Proxy --> AdminUI
  RSC --> ClientUI
  ClientUI -.->|"Lazy load (WebGL capable)"| Viewer3D
  Viewer3D --> Storage
  RSC --> Storage
  RSC --> PG
  API --> Auth
  API --> PG
  AdminUI --> Auth
  AdminUI --> PG
  AdminUI --> Storage
  API --> Razorpay
  Razorpay -->|"Signed Webhook POST"| WebhookAPI
  WebhookAPI --> PG
  API --> Email
  API -.->|"Pluggable adapter"| Courier
  API -.->|"Optional / TBD"| SMS
  POS -.->|"Not assumed in v1 (Admin/CSV used)"| API
  Blender --> GLTF --> Storage
```

*(Standalone source: [diagrams/system-architecture.mmd](diagrams/system-architecture.mmd))*

---

## 2. Verified Technology Stack & Dependency Matrix

> **Verified Live on 2026-12-19 (Phase 1.1 Audit):** Every version below matches the npm **`latest` stable dist-tag** (zero alpha/beta/rc/canary/deprecated packages), except **`typescript`**, where `6.0.3` is deliberately pinned below `7.1.2` to satisfy ESLint peer bounds. Zero packages were installed in the workspace.

| Layer | Package / Tool | Recommended Pin (Stable) | Latest Dist-Tag Verified | Key Peers / Engines Verified | Compatibility Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Runtime** | Node.js | **`24.x` LTS** (`.nvmrc` / `.node-version`, `>=24.15.0 <25`) | Local: `26.12.1` (Active LTS) | `supabase-js >=22`, `vitest ^22.12 \|\| ^24 \|\| >=26`, `jsdom ^22.22.2 \|\| ^24.15 \|\| >=26`, `eslint ^20.19 \|\| ^22.13 \|\| >=24` | **Compatible** (Vercel supports `24.x` & `26.x`; Node 24 EOL `2028-04-30`, Node 26 EOL `2029-04-30`) |
| **Framework** | `next` | `16.5.3` | `16.5.3` (stable) | `react ^19`, `node >=20.9.0`, `@playwright/test ^1.51.1` | **Compatible.** Note: `middleware.ts` replaced by **`proxy.ts`** |
| **UI Library** | `react` / `react-dom` | `19.3.1` | `19.3.1` (stable) | `react-dom` peer `react ^19.3.1` | **Compatible.** React 19 native `ref` prop |
| **Types** | `@types/react` / `@types/react-dom` | `19.3.4` / `19.3.0` | `19.3.4` / `19.3.0` (stable) | Aligned with React `19.3` & TS `6.0` | **Compatible** |
| **Node Types** | `@types/node` | `24.19.5` (matched to Node 24 LTS) | `26.6.12` (for Node 26) | `vitest`: `^22 \|\| >=24`; `vite`: `>=22.12` | **Compatible** (pin `^24.19.5` with Node 24; `^26.6.12` if using Node 26) |
| **Language** | `typescript` | **`6.0.3`** *(NOT `7.1.2`!)* | `7.1.2` (`latest`) | `eslint-config-next@16.5.3` & `typescript-eslint@8.76.0` require **`>=4.8.4 <6.1.0`** | **Pinned to `6.0.3`.** TS `7.1.2` **fails** peer resolution with ESLint stack (`5.9.3` legacy fallback) |
| **ESLint Config** | `eslint-config-next` / `@next/eslint-plugin-next` | `16.5.3` / `16.5.3` | `16.5.3` (stable) | `eslint >=9.0.0`, `typescript >=4.8.4 <6.1.0` | **Compatible** with ESLint `10.17.0` + TS `6.0.3` (flat config `eslint.config.mjs`) |
| **TS ESLint** | `typescript-eslint` (`parser` + `eslint-plugin`) | `8.76.0` | `8.76.0` (stable) | `eslint ^8.57 \|\| ^9 \|\| ^10`, `typescript >=4.8.4 <6.1.0` | **Compatible** with ESLint `10.17.0` + TS `6.0.3` |
| **Linting** | `eslint` | `10.17.0` | `10.17.0` (stable) | `node ^20.19 \|\| ^22.13 \|\| >=24` | **Compatible** |
| **Styling** | `tailwindcss` + `@tailwindcss/postcss` | `4.3.5` | `4.3.5` (stable) | CSS-first `@theme` config | **Compatible** |
| **UI Primitives** | `shadcn` CLI + `lucide-react` | `4.24.1` / `1.94.0` | `4.24.1` / `1.94.0` (stable) | `node >=20.18.1`, React 19 native | **Compatible** |
| **3D Core** | `three` + `@types/three` | `0.187.0` / `0.187.0` | `0.187.0` / `0.187.0` (stable) | Matched minor; `@types/three` covers `ts5.6`–`ts7.1` | **Compatible** |
| **3D React** | `@react-three/fiber` | `9.8.2` | `9.8.2` (stable) | `react >=19 <19.4`, `three >=0.156` *(R3F v10 is alpha/beta — do NOT use)* | **Compatible** with React `19.3.1` & Three `0.187.0` |
| **3D Helpers** | `@react-three/drei` | `10.7.9` | `10.7.9` (stable) | `react ^19`, `r3f ^9.0.0`, `three >=0.159` *(Drei v11 is alpha — do NOT use)* | **Compatible.** Transpile `['three', '@react-three/fiber', '@react-three/drei']` |
| **Scroll Motion** | `gsap` + `@gsap/react` | `3.15.1` / `2.1.2` | `3.15.1` / `2.1.2` (stable) | `gsap ^3.12.5`, `react >=17` *(GSAP v4 is beta — do NOT use)* | **Compatible.** Always use `useGSAP()` with `scope` |
| **UI Motion** | `motion` *(install instead of `framer-motion`)* | `15.0.3` | `15.0.3` (stable) | `react ^18 \|\| ^19` (same release line as `framer-motion@15.0.3`) | **Compatible.** Import from `motion/react`; do not install both packages |
| **3D Authoring** | Blender | `4.5 LTS` (EOL Jul 2027) or `5.2 LTS` (EOL Jul 2028) | LTS lines | **Not installed locally (`where.exe blender` exit code `1`)** | Install before Phase 6 |
| **GLB Optimizer** | `@gltf-transform/cli` | `4.5.1` | `4.5.1` (stable) | `node >=20` | **Compatible** |
| **Backend SDK** | `@supabase/supabase-js` | `2.120.1` | `2.120.1` (stable) | `node >=22.0.0` | **Compatible** |
| **Supabase SSR** | `@supabase/ssr` | `0.12.7` | `0.12.7` (stable) | `supabase-js ^2.114.0` | **Compatible** |
| **Payments** | `razorpay` | `2.9.8` | `2.9.8` (stable) | Node server-side SDK | **Compatible** |
| **Validation** | `zod` | `4.6.7` | `4.6.7` (stable) | Runtime + TS inference | **Compatible** |
| **Forms / State** | `react-hook-form` + `@hookform/resolvers` + `zustand` | `7.94.0` / `7.0.22` / `5.1.0` | All stable `latest` | Supports `zod ^4` & `react ^19` | **Compatible** |
| **Email** | `resend` | `6.50.0` | `6.50.0` (stable) | `node >=20` | **Compatible** |
| **Unit Testing** | `vitest` + `vite` + `@vitejs/plugin-react` + `jsdom` | `5.1.2` / `8.4.4` / `6.3.1` / `31.3.0` | All stable `latest` | `node ^22.12 \|\| ^24 \|\| >=26` (`jsdom` requires `>=24.15.0` on Node 24) | **Compatible** |
| **E2E Testing** | `@playwright/test` | `1.66.1` | `1.66.1` (stable) | `node >=20` (satisfies Next `^1.51.1`) | **Compatible** |
| **Hosting** | Vercel | Managed | Supports Node `22.x`, `24.x`, `26.x` | Target region `bom1` | **Compatible** |

> **Important Note on `three` & R3F Peer Warnings:** `@react-three/fiber@9.8.2` lists optional React Native/Expo peer deps (`expo`, `expo-gl`). In standard web Next.js projects with npm 11, verify clean install behavior in Phase 2 without unnecessarily installing Expo packages.

---

## 3. Architecture Decision Records (ADRs)

### ADR-001: Modular Monolith with Next.js 16 App Router
- **Status:** Recommended
- **Decision:** Build storefront, checkout APIs, Razorpay webhooks, and role-gated `/admin` inside one well-structured Next.js 16 App Router repository (`src/features/*` domain slices).
- **Rationale:** Reduces operational complexity, shares Zod schemas & TypeScript types across UI and API, eliminates cross-service auth drift, and deploys atomically on Vercel.
- **Trade-off:** Admin and storefront share deployment lifecycle; heavy background jobs must be offloaded to cron/queues/Edge Functions if volume explodes.

### ADR-002: Next.js 16 `proxy.ts` as Lightweight Request Boundary
- **Status:** Recommended
- **Decision:** Use `proxy.ts` (replacing deprecated `middleware.ts`) strictly for security headers, `@supabase/ssr` cookie refresh, lightweight JWT claims validation (`getClaims()`), and coarse redirects — **never** heavy DB queries or business logic.
- **Rationale:** Aligns with Next.js 16 semantics and avoids request waterfalls or stale `.next/server/middleware.js` build errors.

### ADR-003: Dual Animation Strategy (Motion + GSAP)
- **Status:** Recommended
- **Decision:** Use **`motion` (`motion/react`)** for React-driven UI transitions (drawer, modal, filter chips, hover/tap, route/tab states) and **`gsap` + `@gsap/react`** exclusively for editorial scroll choreography (`ScrollTrigger`) and complex sequenced timelines.
- **Rationale:** Right tool for each job; prevents fighting React reconciliation on UI state while retaining 60fps imperative timeline control. Enforce a strict rule: never animate the same DOM property with both libraries simultaneously.

### ADR-004: Supabase PostgreSQL + Append-Only Inventory Ledger
- **Status:** Recommended
- **Decision:** Use Supabase PostgreSQL as the single transactional source of truth with RLS enabled on **every** table, storing all monetary values as integer `paise` (`BIGINT`) and modeling stock changes as immutable `stock_movements` entries mutated only via atomic PostgreSQL RPCs (`SELECT ... FOR UPDATE`).
- **Rationale:** Prevents overselling unique heirloom sarees across concurrent online checkouts and walk-in physical-store sales while creating a full financial/audit trail.

### ADR-005: Progressive-Enhancement 3D (Never Blocking Critical Commerce Path)
- **Status:** Confirmed Requirement / Recommended Pattern
- **Decision:** Render genuine 2D AVIF/WebP imagery on SSR/initial paint; dynamically import the R3F 3D bundle (`next/dynamic` with `ssr: false`) only on 3D-enabled products after capability check + user click or viewport trigger.
- **Rationale:** Protects LCP, JS bundle budget, and battery/data usage for mobile shoppers on Indian 4G networks while fulfilling zero-WebGL fallback requirements.

### ADR-006: PostgreSQL Full-Text Search Before External Search SaaS
- **Status:** Recommended
- **Decision:** Start with PostgreSQL `tsvector` + `pg_trgm` GIN indexes for catalogue search and faceted filters.
- **Rationale:** Zero extra vendor cost, instant consistency with inventory/published state, ample performance up to tens of thousands of SKUs. Revisit Meilisearch/Typesense/Algolia only if catalogue exceeds ~50k SKUs or requires advanced typo/semantic merchandising.

### ADR-007: Pluggable External Adapters (Email, Courier, SMS, POS)
- **Status:** Recommended
- **Decision:** Isolate external providers behind typed TypeScript interfaces in `src/lib/integrations/` (`EmailProvider`, `ShippingProvider`, `SmsProvider`, `PosSyncAdapter`).
- **Rationale:** Lets RANGOLI launch safely without waiting on unconfirmed courier/SMS/POS vendor decisions while avoiding lock-in.

---

## 4. Proposed Repository Structure (Phase 2 Blueprint)

```text
rangoli/
  docs/                         # Phase 1+ living documentation
  public/
    decoders/                   # Self-hosted Draco & Basis/KTX2 WASM decoders
  src/
    app/
      (storefront)/             # Public SSR/ISR routes (/, /sarees, /categories, /collections, /products, /store, /policies)
      (commerce)/               # /cart, /checkout, /wishlist, /orders/[id]
      (account)/                # /login, /signup, /account/**
      admin/                    # RBAC-protected admin portal
      api/
        checkout/
        payments/verify/
        webhooks/razorpay/
        admin/
        cron/release-reservations/
    components/
      ui/                       # shadcn/ui primitives
      layout/                   # Header, mega-menu, footer, cart drawer
    features/
      catalog/                  # Products, categories, collections, search, filters
      three-d/                  # Lazy-loaded R3F viewer, shaders, capability detection
      cart/
      checkout/
      payments/
      inventory/                # Ledger, reservations, offline sales, CSV import
      orders/
      store/                    # Physical store info, appointments
      reviews/
      coupons/
      admin/
    lib/
      supabase/                 # server.ts, browser.ts, service-role.ts (server-only!)
      integrations/             # razorpay, email, shipping, sms, pos-adapter
      validation/               # Shared Zod v4 schemas
      money/                    # INR paise formatting & GST helpers
    proxy.ts                    # Next.js 16 request boundary
  supabase/
    migrations/                 # Versioned SQL schema, indexes, RLS, RPCs
    seed.sql                    # Dev-only non-production fixtures (strictly flagged)
  tests/
    unit/                       # Vitest
    integration/                # Vitest + local Supabase / test DB
    e2e/                        # Playwright (incl. WebGL-disabled mode)
```

---

## 5. Key Limitations & Trade-Offs

| Area | Limitation / Trade-Off | Mitigation |
| :--- | :--- | :--- |
| **TypeScript 7.1** | Confirmed blocked by `eslint-config-next@16.5.3` and `typescript-eslint@8.76.0` (`peerDependencies.typescript: ">=4.8.4 <6.1.0"`) | Pin **`typescript@6.0.3`** in Phase 2 (`5.9.3` fallback); revisit TS 7 only after ESLint peers widen |
| **Serverless Cold Starts & Timeouts** | Vercel Functions have finite execution windows (not suited for live 3D processing or giant CSV imports) | Keep 3D optimization offline; stream/chunk CSV imports; keep webhooks fast (< 2s ack) |
| **Physical Store Sync Latency** | Without confirmed POS API, offline sales require staff Admin entry or CSV import | Simple tablet-friendly "Quick Walk-In Sale" form + prominent low-stock/last-piece warning |
| **3D Content Cost** | High-realism silk/zari draping in Blender requires skilled 3D artist time per SKU | Launch with 10–20 hero SKUs; reuse base drape rigs + swap genuine PBR textures where appropriate |
| **Supabase Free Tier** | Free tier pauses inactive projects and lacks PITR | Upgrade to Supabase Pro before staging/production launch |
