# RANGOLI — Phase 1.1 Final Technical Verification Report

**Project:** RANGOLI — Premium 3D Saree Ecommerce Platform  
**Phase:** 1.1 — Strict Technical Verification & Documentation Audit  
**Workspace:** `d:\Downloads\RANGOLI`  
**Verification Date:** 2026-12-19  
**Mode:** Audit, Live Registry Verification & Documentation Updates Only (Zero app code written; zero packages installed; Phase 2 NOT started)  
**Overall Verdict:** ✅ **TECHNICALLY VERIFIED — READY FOR PHASE 2** *(pending explicit user approval)*

---

## 1. Verification Summary

All **26 original Phase 1 documentation files** (20 Markdown documents + 6 standalone `.mmd` Mermaid diagrams) were inspected line-by-line, cross-checked against live npm registry metadata (`dist-tags`, `version`, `peerDependencies`, `engines`, `deprecated`) and official platform docs, and programmatically diffed for diagram/link drift.

**Headline Findings Caught & Fixed:**
1. **TypeScript 7.1 Peer Conflict (CRITICAL Phase 2 catch):** `eslint-config-next@16.5.3` and `typescript-eslint@8.76.0` strictly require `typescript >=4.8.4 <6.1.0`. Pinning `typescript@7.1.2` would cause `ERESOLVE` on clean install. **Correction applied:** Pin **`typescript@6.0.3`** (`5.9.3` fallback) + **`@types/node@24.19.5`**.
2. **Failed Phase 1 Toolchain Command Isolated:** Exact source of exit code `1` was `where.exe blender 2>$null` (Blender not installed / not on `PATH`). All other CLI checks exited `0`.
3. **Node.js 26 Classification Corrected:** Phase 1 `SCOPE_AND_ASSUMPTIONS.md` (`A-10`) mistakenly called Node 26 "odd/bleeding-edge". Live release schedule confirms **Node.js 26 (`Lithium`) is Active LTS** (EOL `2029-04-30`) and Vercel's default runtime, while **Node.js 24 (`Krypton`) is Maintenance LTS** (EOL `2028-04-30`). **Correction applied:** Verified Node 24 LTS compatibility across all 40 packages and established a reproducible runtime pin.
4. **Diagram Drift Eliminated:** `er-diagram.mmd` vs. `DATABASE_DESIGN.md`, `checkout-payment-flow.mmd` vs. `INTEGRATION_ARCHITECTURE.md`, and `three-d-pipeline.mmd` vs. `THREE_D_ARCHITECTURE.md` were re-synchronized byte-for-byte.
5. **Schema, Auth, Payment & 3D Hardening Gaps Closed:** Added missing `stock_movements.affects_on_hand` column, added `refunds` and `coupon_redemptions` tables, documented `SECURITY DEFINER` `search_path` pinning, `getClaims()` asymmetric-vs-HS256 signing-key caveat, `timingSafeEqual` hex/length guard, `webhook_events` retryable state machine, `payment.failed` retry-window hold rule, full payment reconciliation matrix, `CameraRig` `invalidate()`, and `application/wasm` headers.
6. **Cross-Reference Typo Fixed:** `BUSINESS_REQUIREMENTS.md` referenced `Q-01 through Q-20`; corrected to `Q-01 through Q-17`.

---

## 2. Failed Command Investigation

In Phase 1, the compound PowerShell command checking local dev tools exited with code `1` (`node -v; npm -v; git --version; python --version; where.exe blender 2>$null`). Re-running each command individually with explicit `$LASTEXITCODE` capture proved:

| Command | Output | Exit Code | Status |
| :--- | :--- | :---: | :--- |
| `node -v` | `v26.12.1` | `0` | ✅ Installed (Active LTS) |
| `npm -v` | `11.20.0` | `0` | ✅ Installed |
| `git --version` | `git version 2.56.1.windows.2` | `0` | ✅ Installed |
| `python --version` | `Python 3.14.5` | `0` | ✅ Installed |
| `where.exe blender` | `INFO: Could not find files for the given pattern(s).` | **`1`** | ⚠️ **Exact cause of exit code 1** — Blender is not installed / on PATH |
| Runtime managers (`nvm`, `fnm`, `volta`, `corepack`) | `NOT INSTALLED` (`pnpm` IS installed at `C:\Users\kirti\AppData\Roaming\npm\pnpm.ps1`) | N/A | ⚠️ Install `fnm` or `nvm-windows` in Phase 2 to enforce Node 24 LTS parity locally |

**Impact Assessment:** Missing Blender does **not** block Phases 2–5 (web app, DB, storefront, checkout, payments). Install **Blender `4.5 LTS`** (EOL Jul 2027) or **`5.2 LTS`** (EOL Jul 2028) prior to Phase 6 3D production (`R-09`).

---

## 3. Runtime Verification & Reproducible Pin (Node.js 24 LTS)

### 3.1 Verified Node.js LTS & Vercel Support Facts (`[CONFIRMED]`)
| Node Major | Codename | LTS Phase (Dec 2026) | End-of-Life | Vercel Support | All 40 Packages Compatible? |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **Node 22.x** | Jod | Maintenance LTS | `2027-04-30` | Supported | ✅ (min `22.22.2` for `jsdom@31.3.0`) |
| **Node 24.x** | Krypton | Maintenance LTS | `2028-04-30` | Supported | ✅ (min `24.15.0` for `jsdom@31.3.0`) |
| **Node 26.x** | Lithium | Active LTS | `2029-04-30` | Default runtime | ✅ (local machine runs `v26.12.1`) |

*Tightest engine constraint across the entire verified dependency tree:* **`jsdom@31.3.0`** → `"node": "^22.22.2 || ^24.15.0 || >=26.0.0"`.

### 3.2 Reproducible Runtime Pin (`[RECOMMENDATION]` for Phase 2)
Pin **Node.js 24 LTS** consistently across every tool (avoiding drift between local dev, CI, and Vercel):
- `.nvmrc`: `24`
- `.node-version`: `24`
- `package.json`: `"engines": { "node": ">=24.15.0 <25" }`
- Vercel Project Settings → Build & Deployment → Node.js Version: **`24.x`**
- `@types/node`: **`24.19.5`** (`^24.19.5`, matches Node 24 APIs and satisfies `vitest@5.1.2` & `vite@8.4.4`)
- **Local Machine Action (Phase 2 Day 1):** Install `fnm` or `nvm-windows` and run `fnm install 24 && fnm use` so local dev matches `24.x` instead of `v26.12.1`. *(Verified alternative: if zero local runtime switch is preferred, `26.x` Active LTS is also 100% compatible with Vercel and all packages.)*

---

## 4. Package Compatibility & Stability Matrix (40 Packages Verified Live)

All versions below were queried live from npm (`dist-tags`, `version`, `peerDependencies`, `engines`, `deprecated`) on **`2026-12-19`**. Zero deprecated packages. Zero alpha/beta/rc/canary versions selected.

### 4.1 Core App, Styling & Tooling
| Package | Recommended Pin | `latest` Dist-Tag | Stable? | Node Engine | Peer Compatibility |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `next` | `16.5.3` | `16.5.3` | ✅ | `>=20.9.0` | `react ^19`, `@playwright/test ^1.51.1` ✅ |
| `eslint-config-next` | `16.5.3` | `16.5.3` | ✅ | — | `eslint >=9.0.0`, **`typescript >=4.8.4 <6.1.0`** ✅ with TS `6.0.3` |
| `@next/eslint-plugin-next` | `16.5.3` | `16.5.3` | ✅ | — | Bundled / aligned with Next `16.5.3` ✅ |
| `react` | `19.3.1` | `19.3.1` | ✅ | `>=0.10.0` | Matches `next`, `r3f`, `drei`, `motion`, `rhf` ✅ |
| `react-dom` | `19.3.1` | `19.3.1` | ✅ | — | `react ^19.3.1` ✅ |
| `@types/react` | `19.3.4` | `19.3.4` | ✅ | — | Tagged `ts5.6`–`ts7.1` ✅ |
| `@types/react-dom` | `19.3.0` | `19.3.0` | ✅ | — | `@types/react ^19.3.0` ✅ |
| `@types/node` | **`24.19.5`** | `26.6.12` | ✅ | — | Matched to Node 24 LTS; satisfies `vitest` & `vite` ✅ |
| `typescript` | **`6.0.3`** | `7.1.2` | ✅ | `>=16.20.0` | **Deliberate pin below `7.1.2`** to satisfy `<6.1.0` ESLint peer bound (`5.9.3` fallback) |
| `eslint` | `10.17.0` | `10.17.0` | ✅ | `^20.19 \|\| ^22.13 \|\| >=24` | Flat config (`eslint.config.mjs`); supported by `eslint-config-next@16.5.3` ✅ |
| `typescript-eslint` | `8.76.0` | `8.76.0` | ✅ | `^18.18 \|\| ^20.9 \|\| >=21.1` | `eslint ^10.0.0`, **`typescript >=4.8.4 <6.1.0`** ✅ |
| `@typescript-eslint/parser` | `8.76.0` | `8.76.0` | ✅ | `^18.18 \|\| ^20.9 \|\| >=21.1` | `eslint ^10.0.0`, **`typescript >=4.8.4 <6.1.0`** ✅ |
| `@typescript-eslint/eslint-plugin` | `8.76.0` | `8.76.0` | ✅ | `^18.18 \|\| ^20.9 \|\| >=21.1` | `parser ^8.76.0`, `eslint ^10.0.0`, **`typescript >=4.8.4 <6.1.0`** ✅ |
| `tailwindcss` | `4.3.5` | `4.3.5` | ✅ | — | CSS-first `@theme` ✅ |
| `@tailwindcss/postcss` | `4.3.5` | `4.3.5` | ✅ | — | Matched to Tailwind `4.3.5` ✅ |
| `shadcn` | `4.24.1` | `4.24.1` | ✅ | `>=20.18.1` | Native Tailwind v4 & React 19 ✅ |
| `lucide-react` | `1.94.0` | `1.94.0` | ✅ | — | `react ^19.0.0` ✅ |

### 4.2 3D, Motion & Asset Pipeline
| Package | Recommended Pin | `latest` Dist-Tag | Stable? | Node Engine | Peer Compatibility |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `three` | `0.187.0` | `0.187.0` | ✅ | — | Satisfies R3F `>=0.156` & Drei `>=0.159` ✅ |
| `@types/three` | `0.187.0` | `0.187.0` | ✅ | — | Matched minor; tagged `ts5.6`–`ts7.1` ✅ |
| `@react-three/fiber` | `9.8.2` | `9.8.2` | ✅ | — | `react >=19 <19.4`, `three >=0.156` ✅ *(v10 is alpha/beta — excluded)* |
| `@react-three/drei` | `10.7.9` | `10.7.9` | ✅ | — | `react ^19`, `r3f ^9.0.0`, `three >=0.159` ✅ *(v11 is alpha — excluded)* |
| `gsap` | `3.15.1` | `3.15.1` | ✅ | — | Free plugins included ✅ *(v4 is beta — excluded)* |
| `@gsap/react` | `2.1.2` | `2.1.2` | ✅ | — | `gsap ^3.12.5`, `react >=17` ✅ |
| `motion` | `15.0.3` | `15.0.3` | ✅ | — | `react ^19.0.0` ✅ *(Use `motion/react`; do NOT also install `framer-motion@15.0.3`)* |
| `@gltf-transform/cli` | `4.5.1` | `4.5.1` | ✅ | `>=20` | Dev/CLI optimizer only ✅ |

*(Note: `framer-motion@15.0.3` was also queried — identical version and peer bounds to `motion@15.0.3`; pick `motion` only to avoid duplicate dependency bloat.)*

### 4.3 Backend, Payments, Validation, Forms & Email
| Package | Recommended Pin | `latest` Dist-Tag | Stable? | Node Engine | Peer Compatibility |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `@supabase/supabase-js` | `2.120.1` | `2.120.1` | ✅ | `>=22.0.0` | ✅ on Node 24 LTS |
| `@supabase/ssr` | `0.12.7` | `0.12.7` | ✅ | — | `supabase-js ^2.114.0` ✅ |
| `razorpay` | `2.9.8` | `2.9.8` | ✅ | — | Server-only SDK (`import 'server-only'`) ✅ |
| `zod` | `4.6.7` | `4.6.7` | ✅ | — | Satisfies `@hookform/resolvers` `zod ^4.0.0` ✅ |
| `react-hook-form` | `7.94.0` | `7.94.0` | ✅ | `>=18.0.0` | `react ^19` ✅ |
| `@hookform/resolvers` | `7.0.22` | `7.0.22` | ✅ | — | `react-hook-form ^7.55.0`, `zod ^4.0.0` ✅ |
| `zustand` | `5.1.0` | `5.1.0` | ✅ | `>=12.20.0` | `react >=18.0.0` ✅ |
| `resend` | `6.50.0` | `6.50.0` | ✅ | `>=20` | Recommended email adapter ✅ |

### 4.4 Testing Stack
| Package | Recommended Pin | `latest` Dist-Tag | Stable? | Node Engine | Peer Compatibility |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `vitest` | `5.1.2` | `5.1.2` | ✅ | `^22.12 \|\| ^24 \|\| >=26` | `vite ^8.0.0`, `@types/node >=24.0.0` ✅ |
| `vite` | `8.4.4` | `8.4.4` | ✅ | `^20.19 \|\| >=22.12` | `@types/node >=22.12.0` ✅ |
| `@vitejs/plugin-react` | `6.3.1` | `6.3.1` | ✅ | `^20.19 \|\| >=22.12` | `vite ^8.0.0` ✅ |
| `jsdom` | `31.3.0` | `31.3.0` | ✅ | `^22.22.2 \|\| ^24.15 \|\| >=26` | ✅ on Node `>=24.15.0` |
| `@playwright/test` | `1.66.1` | `1.66.1` | ✅ | `>=20` | Satisfies Next `^1.51.1` ✅ |

### 4.5 Combined Compatibility Verdict: Next.js 16 + React 19 + TypeScript + ESLint 10 + R3F 9
- **With `typescript@7.1.2`:** ❌ **INCOMPATIBLE** (`eslint-config-next@16.5.3` and `typescript-eslint@8.76.0` both declare `peerDependencies.typescript: ">=4.8.4 <6.1.0"`). Do NOT install TS 7.1 in Phase 2.
- **With `typescript@6.0.3`:** ✅ **COMPATIBLE** across Next.js `16.5.3`, React `19.3.1`, ESLint `10.17.0`, `eslint-config-next@16.5.3`, `typescript-eslint@8.76.0`, `@react-three/fiber@9.8.2`, `@react-three/drei@10.7.9`, and `three@0.187.0`!
- **Phase 2 Day 1 Smoke Note:** `@react-three/fiber@9.8.2` lists optional React Native/Expo peer deps (`expo`, `expo-gl`). Verify npm 11 installs cleanly without adding Expo packages; run `next build` + `eslint .` + `tsc --noEmit` immediately after bootstrap.

---

## 5. Architecture & Domain Verification (Including Required Decisions)

| Audit Area | Findings & Confirmed Decision | Updated Doc(s) |
| :--- | :--- | :--- |
| **Supabase SSR Auth & RLS** | Confirmed `proxy.ts` (`getClaims()` for lightweight checks, `getUser()` for mutations & all `/admin` access). Added two critical hardening details: (a) `getClaims()` only verifies locally without network call under **asymmetric signing keys (RS256/ES256 JWKS)** — verify signing mode in Phase 3; (b) every `SECURITY DEFINER` RPC **must** pin `SET search_path = public, pg_temp;`, revoke `PUBLIC`, and grant minimal execute roles. `user_roles` mutations strictly require `super_admin` (`aal2` MFA) or service-role bootstrap. | `SECURITY_ARCHITECTURE.md` |
| **Unique SKU & 1-of-1 Saree Handling** | Verified `product_variants.is_unique_piece` model: enforces `SUM(inventory.on_hand) <= 1` across locations, caps global online reservations at `1`, and blocks walk-in offline sales with `RESERVED_BY_ONLINE_CHECKOUT` warning if a customer is mid-payment online. | `DATABASE_DESIGN.md` |
| **Online & Offline Inventory Sync** | Confirmed **zero POS assumption** in v1. Default Option A uses tablet-friendly Admin Walk-In Sale entry + end-of-day CSV reconciliation. Pluggable `PosSyncAdapter` interface reserved for future API-capable POS without blocking launch. | `INTEGRATION_ARCHITECTURE.md`, `BUSINESS_REQUIREMENTS.md` |
| **Auditable Stock Movements & Returns** | Caught missing **`affects_on_hand boolean`** column referenced by ledger invariant query — added to `stock_movements` in both `DATABASE_DESIGN.md` and `er-diagram.mmd`. Confirmed `RESERVE`/`RELEASE` set `affects_on_hand = false`; physical events (`PURCHASE_IN`, `SALE_ONLINE`, `SALE_OFFLINE`, `RETURN_*`, `TRANSFER_*`, `DAMAGE_LOSS`, `ADJUSTMENT_*`) set `true`. Pre-dispatch cancel releases/restores immediately; post-dispatch return restores `on_hand` **only after physical QC receipt**. | `DATABASE_DESIGN.md`, `er-diagram.mmd` |
| **Razorpay Verification & Reconciliation** | Added hex-regex + equal-byte-length guard prior to `crypto.timingSafeEqual` (prevents `RangeError` crash on malformed headers). Added `webhook_events` retryable state machine (`received` → `processing` → `processed`/`failed`), explicit `refunds` & `coupon_redemptions` tables, `payment.failed` retry-window guard (keep hold until `expires_at`), and full 7-scenario **Payment Reconciliation Matrix** (incl. late UPI capture near expiry). | `SECURITY_ARCHITECTURE.md`, `INTEGRATION_ARCHITECTURE.md`, `DATABASE_DESIGN.md`, `checkout-payment-flow.mmd` |
| **Role-Based Admin Permissions** | Confirmed 5-role matrix (`customer`, `support_agent`, `catalog_manager`, `store_manager`, `super_admin`) with 4-layer defense (`proxy.ts` → `getUser()` + `aal2` MFA + DB role check → RLS → `audit_logs`). No `user_metadata` role trust. | `SECURITY_ARCHITECTURE.md` |
| **2D-First Rendering & 3D Progressive Enhancement** | Aligned `three-d-pipeline.mmd` & `THREE_D_ARCHITECTURE.md` with `RESPONSIVE_REQUIREMENTS.md` (Desktop: click or intersection; **Mobile: click-to-load only**). Added `CameraRig` `invalidate()` requirement for `frameloop="demand"`, `application/wasm` headers for self-hosted Draco/Basis decoders, and shared loader cache vs. per-model disposal discipline. | `THREE_D_ARCHITECTURE.md`, `three-d-pipeline.mmd` |
| **Diagram Synchronization** | Eliminated drift between standalone `.mmd` files and inline docs; verified **all 6 `.mmd` files match their inline copies byte-for-byte** (see validation check output). | `SYSTEM_ARCHITECTURE.md`, `DATABASE_DESIGN.md`, `INTEGRATION_ARCHITECTURE.md`, `THREE_D_ARCHITECTURE.md` + `.mmd` files |

---

## 6. Remaining Client Dependencies (`Q-01`–`Q-17`, Unchanged — Never Fabricated)

No client credentials, legal details, store addresses, SKUs, or genuine photos have been received yet. All 17 items remain tracked in [SCOPE_AND_ASSUMPTIONS.md §5](../project/SCOPE_AND_ASSUMPTIONS.md). Highest-priority launch blockers:
- **Brand & Legal:** `Q-01` (logo, heritage copy, brand colors), `Q-02` (legal name, registered address, GSTIN, Grievance Officer).
- **Catalogue & Media:** `Q-03` (active categories, SKU count, price band, 1-of-1 mix), `Q-04` (genuine multi-angle photos, target 3D SKU count).
- **Tax & Policies:** `Q-05` (GST-inclusive vs. exclusive, CA HSN verification), `Q-08` (return/exchange/cancellation window).
- **Physical Store & POS:** `Q-11` (verified address, hours, phone, appointments), `Q-12` (POS software existence/API, shared vs. separate stock pool).
- **Payments, Shipping & Cloud:** `Q-07` (Razorpay KYC, COD decision), `Q-10` (courier partner, shipping zones), `Q-15` (domain & cloud account ownership).

---

## 7. Updated Phase 1 / 1.1 Acceptance Checklist

| Criterion | Status | Evidence |
| :--- | :---: | :--- |
| All 26 Phase 1 files inspected | ✅ | Reviewed every `.md` and `.mmd` file |
| Exact exit-code-1 command isolated | ✅ | `where.exe blender` → exit `1` (Blender missing) |
| Node.js 24 LTS compatibility & pin established | ✅ | `.nvmrc` / `.node-version` = `24`, `engines.node: ">=24.15.0 <25"`, `@types/node@24.19.5` |
| All proposed package versions & peers verified live | ✅ | 40 packages + `@types/node@24` + `typescript@6.0` queried from npm |
| Combined Next 16 + React 19 + TS + ESLint 10 + R3F 9 check | ✅ | TS `7.1.2` caught as incompatible; pinned to **`typescript@6.0.3`** |
| All pinned versions confirmed stable (`latest`, zero alpha/beta/rc/canary) | ✅ | `dist-tags` verified for every package |
| Supabase SSR auth & RLS audited and hardened | ✅ | `getClaims()` key-mode caveat, `SECURITY DEFINER` pinning, RBAC MFA |
| Inventory concurrency, reservations, cancels & returns verified | ✅ | `affects_on_hand` fixed; 1-of-1 & QC return rules documented |
| Razorpay verification & webhook idempotency audited | ✅ | `timingSafeEqual` guard, retryable `webhook_events`, reconciliation matrix |
| Mobile 3D loading & WebGL fallback verified | ✅ | Mobile click-to-load synced; `CameraRig` `invalidate()`, WASM headers |
| All 6 standalone `.mmd` diagrams match inline docs byte-for-byte | ✅ | Programmatically verified |
| Zero app code written / zero packages installed / Phase 2 not started | ✅ | Only `docs/` exists in workspace |

---

## 8. Final Recommendation

1. **Phase 1 + Phase 1.1 technical foundation is now solid and ready for Phase 2 implementation.**
2. **Before starting Phase 2 commands on Day 1:** install `fnm` (or `nvm-windows`) locally to activate Node `24.15+` LTS, or confirm explicitly if you prefer pinning Node `26.x` Active LTS instead.
3. **Use the exact Phase 1.1 pinned versions** — especially **`typescript@6.0.3`** (NOT `7.1.2`) and **`@types/node@24.19.5`** (with Node 24) — to avoid immediate ESLint/peer-dependency failures.
4. **Parallel non-code actions recommended for the client immediately:** Razorpay KYC submission, genuine saree photography shoot, CA HSN/GST sign-off, and POS/store confirmation (`Q-01`–`Q-17`).

**STOPPED after Phase 1.1 as instructed. Waiting for explicit approval before beginning Phase 2.**
