# 8-Phase Execution Roadmap — RANGOLI

**Phase:** 1 of 8 (Currently Executing)  
**Last Updated:** 2026-12-19 (Revised in Phase 1.1 Technical Verification)  
**Governance Rule:** No phase may begin until the preceding phase's acceptance criteria pass and explicit approval is granted.

---

## 1. Visual Phase Sequence

```mermaid
flowchart LR
  P1["Phase 1: Foundation & Requirements"] --> P2["Phase 2: App Setup & Design System"]
  P2 --> P3["Phase 3: Database, Auth & RLS"]
  P3 --> P4["Phase 4: Core Storefront & Catalogue"]
  P4 --> P5["Phase 5: Cart, Checkout, Razorpay & Inventory"]
  P4 --> P6["Phase 6: 3D Pipeline, Viewer & Admin Ops"]
  P5 --> P6
  P6 --> P7["Phase 7: QA, Security, Perf & UAT"]
  P7 --> P8["Phase 8: Launch, Training & Stabilization"]
```

---

## 2. Detailed Phase Breakdown

> Durations below are indicative engineering estimates (`[ASSUMPTION]`) — actual schedule depends on client response speed (`Q-01`–`Q-17`), genuine photography readiness, and 3D SKU count.

| Phase | Name | Dependencies | Key Deliverables & Milestones | Key Risks | Acceptance Criteria |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **1** | **Project Foundation & Requirements** *(Current)* | Client brief | All Phase 1 docs, verified stack matrix, ADRs, ER & schema plan, security/RLS plan, 3D pipeline, test strategy, roadmap, risk register, client questionnaire | Missing client business/POS/legal inputs | Every required doc exists, internally consistent, diagrams valid, Phase 1 completion report approved |
| **2** | **Project Bootstrap & Design System** *(~1 wk)* | Phase 1 & 1.1 approval + `Q-01`, `Q-15` | Pin **Node 24 LTS** (`.nvmrc`, `.node-version`, `engines.node`), init Next.js `16.5.3` + React `19.3.1` + **`typescript@6.0.3`** + `eslint@10.17.0` + `eslint-config-next@16.5.3` + Tailwind v4 + `shadcn/ui`, `proxy.ts`, Vitest + Playwright scaffolding, design tokens, Header/Footer/Layout shell, CI pipeline | Delayed brand logo/colors; local machine needs `fnm`/`nvm-windows` for Node 24 parity | Clean `npm run build`, lint, typecheck, dummy unit + E2E smoke test green in CI; design tokens approved |
| **3** | **Database, Auth, Storage & RLS** *(~1.5 wk)* | Phase 2 + `Q-03`, `Q-12`, `Q-17` | Supabase Dev/Staging projects (`ap-south-1`), versioned SQL migrations (18 core + supporting tables), indexes, RLS policies, ledger immutability triggers, atomic stock RPCs, Auth + MFA for admins, Storage buckets, dev-only seed fixtures | Schema rework if tax/POS/pickup model changes late | Automated RLS negative tests 100% pass; ledger invariant & concurrency race test pass; migrations reproducible |
| **4** | **Storefront, Catalogue & Store Pages** *(~2 wk)* | Phase 3 + `Q-02`, `Q-04`, `Q-08`, `Q-11` | Homepage, `/sarees`, `/categories/[slug]`, `/collections/[slug]`, `/search` + URL facets, genuine-media PDP, Wishlist, `/store` + appointments, `/our-craft`, `/contact`, all Policy pages, SEO metadata + JSON-LD | Delay in genuine saree photography blocking realistic QA | Full responsive browse/filter/search works across 360px–1440px; zero broken/mismatched product images; LCP ≤ 2.5s target met |
| **5** | **Cart, Checkout, Razorpay & Omnichannel Inventory** *(~2–2.5 wk)* | Phase 3 & 4 + `Q-05`, `Q-06`, `Q-07`, `Q-10` | Guest/auth Cart + merge, Coupon engine, Indian address/GST engine, atomic checkout reservation + expiry cron, Razorpay order + HMAC verify + idempotent webhook, invoice PDF, transactional emails, shipping adapter + manual AWB | Delayed Razorpay KYC; tax/HSN changes from CA; dropped UPI callbacks | Razorpay test-mode E2E passes incl. tampered signature, duplicate webhook, dropped-tab & unique-SKU race tests |
| **6** | **3D Showcase Pipeline & Full Admin Dashboard** *(~2.5–3 wk)* | Phase 4 & 5 + Blender LTS + `Q-04` (hero SKUs) | Install Blender LTS + `gltf-transform`, model/optimize launch hero SKUs (desktop ≤ 8 MB / mobile ≤ 3.5 MB), lazy R3F viewer + lighting presets + camera rig + reduced-motion + WebGL fallback; complete RBAC `/admin` (products, 3D binder, inventory, offline walk-in sale, CSV import, orders, refunds, coupons, reviews, audit logs) | 3D artist turnaround bottleneck; mobile Safari OOM; zari texture artifacts | All hero GLBs pass QA checklist; 3D lazy load doesn't bloat non-3D bundle; WebGL-off fallback verified; admin can run full daily store ops |
| **7** | **QA, Security, Performance, Accessibility & UAT** *(~1.5–2 wk)* | Phase 5 & 6 + genuine catalogue data | Complete Vitest/Playwright suite, no-WebGL E2E, axe-core AA sweep, OWASP/RLS pen-test review, CSP enforce check, Lighthouse CI & k6 festive smoke test, cross-device Android/iOS Safari 3D QA, client UAT sign-off | Last-minute copy/policy gaps or mid-range Android FPS issues | Zero Critical/High bugs; Core Web Vitals & a11y gates green; client signs UAT acceptance |
| **8** | **Production Launch, Training & Stabilization** *(~1 wk + hypercare)* | Phase 7 + `Q-02`, `Q-15` (live creds/DNS) | Provision Prod Supabase Pro + Vercel Prod (`bom1`) + Razorpay Live, DNS + SPF/DKIM/DMARC, verified genuine catalogue load, low-value live payment smoke test, backups/PITR + monitoring alerts, staff SOP & offline-sale training, 14-day hypercare | Webhook URL misconfig in live Razorpay; unlogged store sales during launch week | Live checkout + webhook verified, alerts tested, backups verified, staff trained, project handed over |

---

## 3. Critical Path & Parallelization

- **Critical Path:** `Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 7 → Phase 8`.
- **Parallelizable Track (starts as soon as client supplies hero saree photos & Blender workstation ready):** 3D asset modeling/baking in Blender runs in parallel with Phases 4–5 so launch GLBs arrive ready when the Phase 6 viewer integrates.
- **Client Non-Technical Critical Path (Start Immediately After Phase 1!):**
  1. Razorpay merchant KYC approval (can take days to weeks).
  2. Genuine saree multi-angle photography shoot & metadata spreadsheet.
  3. CA verification of GSTIN, HSN codes, and tax-inclusive vs. tax-exclusive pricing.
  4. Legal policy review & physical store/POS inventory confirmation.

---

## 4. Recommended Next Step (Phase 2 Gate)
Hold execution at the end of Phase 1 until the user approves:
1. Phase 1 documentation deliverables.
2. Verified technology stack choices (**Node.js 24 LTS**, **TypeScript `6.0.3`**, Next.js `16.5.3`, ESLint `10.17.0`, R3F `9.8.2`).
3. Responses to blocker client questions (`Q-01`–`Q-05`, `Q-08`, `Q-11`, `Q-12` — non-blocking engineering setup in Phase 2 can proceed even while photography/KYC run in parallel!).
