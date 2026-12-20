# Scope, Assumptions & Open Client Questions — RANGOLI

**Phase:** 1 of 8  
**Last Updated:** 2026-12-19 (Revised in Phase 1.1 Technical Verification)

---

## 1. Phase 1 Scope vs. Full 8-Phase Product Scope

### 1.1 This Phase (Phase 1 — Executed Now)
- **In Scope:** Workspace inspection, live technology version & peer-compatibility verification, business/functional/non-functional requirements, system/security/integration/database architecture, ER diagram & proposed SQL schema design, sitemap & visual/responsive direction, 3D architecture & Blender-to-GLB asset pipeline, testing strategy, 8-phase roadmap, risk register, client questionnaire, and Phase 1 completion report.
- **Out of Scope in Phase 1:** Running `npm install`, scaffolding Next.js app code, provisioning Supabase/Vercel/Razorpay projects, creating Blender assets, writing database migrations against a live DB, or building UI pages.

### 1.2 Full Platform v1 Scope (Phases 2–8 — After Approval)
- **In Scope:** Custom luxury saree storefront (App Router), saree taxonomy/search/filters, PDP with genuine imagery + optional 3D viewer (with 2D fallback), wishlist, cart, checkout, Indian address/INR/GST structure, Razorpay online payments + webhook reconciliation, customer accounts + DPDP controls, physical store page + offline-sale ledger console, auditable multi-location inventory & stock movements, role-protected admin dashboard, transactional email notifications, policy pages, automated testing & production deployment.
- **Out of Scope for v1 (Future Backlog unless client explicitly expands scope):**
  - Direct third-party POS hardware/API integration (only pluggable adapter contract designed; no POS assumed).
  - Real-time AR Virtual Try-On ("try saree on camera body") — significantly higher R&D cost & privacy impact; revisit post-v1.
  - Native iOS / Android mobile apps (responsive web first).
  - Multi-vendor marketplace / third-party sellers.
  - International multi-currency checkout (INR India-only for v1 `[ASSUMPTION]`).
  - Automated AI saree recommendation engine / chatbot.
  - ERP/accounting two-way sync (Tally/Zoho export CSV can be added post-v1 if requested).

---

## 2. Confirmed Facts (`[CONFIRMED]`)

1. Project name is **RANGOLI**, a **premium 3D saree ecommerce platform** serving both **online ecommerce and a physical retail store**.
2. Workspace `d:\Downloads\RANGOLI` was empty at Phase 1 start.
3. Local developer machine has `Node v26.12.1`, `npm 11.20.0`, `git 2.56.1`, `Python 3.14.5`, and `pnpm`; **`where.exe blender` exited with code `1` (Blender is not installed / on PATH)** and no Node version manager (`nvm`/`fnm`/`volta`/`corepack`) is currently installed.
4. Currency is **INR** within the **Indian ecommerce context**.
5. Multiple saree categories must be supported.
6. Product images must be **genuine** and accurately linked to their exact product/variant.
7. Real business facts must never be fabricated.
8. Physical-store inventory integration must be investigated; **do not assume a POS exists**.
9. Online and offline stock movements must be **auditable**.
10. Payment status must be verified **server-side**.
11. Storefront must remain **100% functional without WebGL**.
12. 3D assets must be optimized for **mobile and desktop**.
13. Admin functions must be **protected**; customer data must never be publicly exposed via database access.
14. All requested stack package versions were queried live from the npm registry during Phase 1 (documented in [SYSTEM_ARCHITECTURE.md](../architecture/SYSTEM_ARCHITECTURE.md)).

---

## 3. Working Planning Assumptions (`[ASSUMPTION]`)

| ID | Assumption | Impact if Wrong | Validation Timing |
| :--- | :--- | :--- | :--- |
| A-01 | Primary traffic & orders are pan-India (INR only, English UI) | International shipping, customs/HSN export, multi-currency payment gateway needed | Phase 1→2 gate |
| A-02 | Launch starts with 1 physical flagship store (`PHYSICAL_STORE`) + optional dispatch location; schema supports N stores | Minimal impact (multi-location schema already planned) | Phase 1→2 gate |
| A-03 | Physical store has no confirmed REST/webhook POS API; v1 uses Admin offline-sale entry + CSV reconciliation | If a POS with API exists, Phase 5 scope grows to add sync adapter | Phase 1→2 gate |
| A-04 | Only a curated subset of hero/flagship sarees (e.g., 10–30 SKUs at launch) receive bespoke 3D GLB assets initially; rest use genuine multi-angle 2D photos | If 100% of 200+ SKUs require 3D at launch, 3D production timeline/cost multiplies significantly | Phase 1→2 gate |
| A-05 | Sarees are primarily unstitched woven fabrics (GST HSN `5007` silk, `5208` cotton, `5407` synthetic — flat 5% subject to CA verification) | Pre-stitched sarees / stitched designer blouses may carry different HSN/GST slabs | Before Phase 4 billing |
| A-06 | Standard Razorpay merchant account (INR) will be onboarded under the client's legal entity | Required before Phase 5 live payments (test mode works during dev) | Phase 3/4 |
| A-07 | Guest browsing works without login; checkout supports both authenticated users and guest checkout | Disabling guest checkout simplifies order history UX slightly but can hurt conversion | Phase 1→2 gate |
| A-08 | COD is **disabled** at v1 launch unless client explicitly opts in with verification rules | Enabling COD requires OTP/RTO risk checks & COD settlement ledger | Phase 1→2 gate |
| A-09 | Client will supply genuine product photography and brand logo/copy prior to Phase 4/7 seeding | Lack of genuine photos blocks production launch (per business rule P3) | Before Phase 4 |
| A-10 | **Node.js 24 LTS** (`24.x`, min `24.15.0` due to `jsdom@31.3.0`) will be pinned via `.nvmrc`, `.node-version`, `package.json` `engines.node`, and Vercel Project Settings for reproducible CI & production builds. *(Correction from Phase 1.1: Node.js 26 `Lithium` is actually **Active LTS** through Apr 2029 and Vercel's default runtime — NOT "odd/bleeding-edge". Node 24 `Krypton` is Maintenance LTS through Apr 2028; both 24.x and 26.x are 100% engine-compatible with all verified packages.)* | Local dev currently runs `v26.12.1` without a version manager; install `fnm` or `nvm-windows` in Phase 2 to match `24.x` (or formally opt into `26.x` Active LTS) | Phase 2 Day 1 |

---

## 4. Key Architectural & Product Recommendations (`[RECOMMENDATION]`)

- Pin **Next.js 16.5.3 + React 19.3.1 + Tailwind v4.3.5 + R3F v9.8.2 + Drei v10.7.9 + ESLint 10.17.0**.
- **Pin `typescript@6.0.3` (NOT `7.1.2`):** Verified in Phase 1.1 that both `eslint-config-next@16.5.3` and `typescript-eslint@8.76.0` enforce `peerDependencies.typescript: ">=4.8.4 <6.1.0"`. Upgrading to TS `7.1.2` causes `ERESOLVE` conflicts on clean install. Keep `typescript@5.9.3` as legacy fallback only if a third-party plugin rejects TS 6.0.
- Adopt **`motion` (`motion/react`)** for UI state/layout animations alongside **`gsap` + `@gsap/react`** for scroll storytelling.
- Deploy **Supabase PostgreSQL + Vercel Functions** both in **Mumbai (`ap-south-1` / `bom1`)**.
- Store all money values as **`BIGINT` integer `paise`** (`₹1 = 100 paise`) to eliminate floating-point rounding bugs and align with Razorpay.
- Start with **10–20 hero 3D sarees** using Blender LTS (`4.5 LTS` or `5.2 LTS`) + `gltf-transform` Draco/KTX2 pipeline instead of blocking launch on hundreds of 3D scans.
- Use **Resend** (or AWS SES) for transactional emails, abstracted behind a clean adapter.
- Use **Shiprocket** (or Delhivery/BlueDart) as a pluggable courier layer only after client confirms preferred shipping partner.

---

## 5. Missing Client Information / Open Questions (`[PENDING CLIENT INPUT]`)

| ID | Category | Missing Information / Question | Priority | Blocks Phase |
| :--- | :--- | :--- | :--- | :--- |
| Q-01 | Brand | Official legal business name, brand tagline, heritage story, approved logo files (SVG/PNG), and existing brand colors/fonts (if any) | **Blocker** | Phase 2/3 |
| Q-02 | Legal / Tax | Registered office address, **GSTIN**, CIN/entity type, Grievance Officer name/email/phone (required for Indian ecommerce rules) | **Blocker** | Phase 4/8 |
| Q-03 | Catalogue | Total launch SKU count, active saree categories, price band (min/max/AOV in ₹), unique 1-of-1 vs. multi-stock mix | **Blocker** | Phase 3/4 |
| Q-04 | Media | Who is supplying genuine high-resolution product photos (multi-angle) and target SKU count for **3D GLB modelling**? Any existing 3D/turntable assets? | **Blocker** | Phase 3/6 |
| Q-05 | Tax / Pricing | Are displayed prices **GST-inclusive** (standard Indian D2C MRP) or GST-exclusive? Confirm HSN codes & rates with client's Chartered Accountant (especially pre-stitched/blouse combos) | **Blocker** | Phase 4 |
| Q-06 | Checkout | Allow **guest checkout** or mandate login? Auth methods desired (email/password, Google OAuth, phone OTP)? | High | Phase 3 |
| Q-07 | Payments | Confirm **Razorpay** account ownership/KYC status. Is **Cash on Delivery (COD)** required (with caps/fees)? | High | Phase 5 |
| Q-08 | Policies | Exact **Return / Exchange / Cancellation** window, non-returnable categories (e.g., customized blouse/fall-pico), refund timelines | **Blocker** | Phase 4/8 |
| Q-09 | Services | Offer **fall & pico**, **blouse stitching**, or **gift wrapping** online? Fixed price or custom measurements? | Medium | Phase 4 |
| Q-10 | Shipping | Pan-India only or international? Preferred courier aggregator (Shiprocket, Delhivery, BlueDart, etc.)? Free-shipping threshold (₹)? | High | Phase 5 |
| Q-11 | Physical Store | Number of stores, verified street address(es), Google Maps link, opening hours, store phone/WhatsApp number, bridal appointment flow? | **Blocker** | Phase 4/8 |
| Q-12 | POS / Inventory | Existing POS/billing software name (if any), API availability, barcode usage, and **shared vs. separate** online/offline stock pool? | **Blocker** | Phase 3/5 |
| Q-13 | Trust / Proof | Do sarees carry **Silk Mark / Handloom Mark / GI tags** or certifications to display? | Medium | Phase 4 |
| Q-14 | Notifications | Official sender email domain, SMS/WhatsApp Business requirement & DLT registration status (India TRAI rule for SMS) | High | Phase 6 |
| Q-15 | Domain / Cloud | Desired production domain name, DNS registrar, and ownership of Vercel, Supabase, Razorpay, and email provider accounts | High | Phase 2/8 |
| Q-16 | Language | English (India) only for v1, or regional language support required? | Low | Phase 2 |
| Q-17 | Roles | List of initial staff roles & number of admin/store-manager users (for RBAC & MFA rollout) | Medium | Phase 3/6 |
