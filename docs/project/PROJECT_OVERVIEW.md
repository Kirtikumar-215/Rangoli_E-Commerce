# Project Overview — RANGOLI

**Project Name:** RANGOLI  
**Project Type:** Premium 3D Saree Ecommerce Platform (Omnichannel: Online Storefront + Physical Retail Store)  
**Primary Market & Currency:** India — INR (`₹`), stored internally in integer `paise`  
**Phase:** 1 of 8 — Project Foundation & Requirements  
**Status:** Planning & Documentation Only (Awaiting Approval for Phase 2)

---

## 1. Executive Summary

**RANGOLI** is a client project for a premium Indian saree brand operating across **two sales channels**: a direct-to-consumer (D2C) online ecommerce platform and an existing physical retail store (`[CONFIRMED]`). The platform combines editorial, luxury retail presentation with selective, high-craft **interactive 3D saree inspection** (powered by Blender-authored GLB assets and React Three Fiber) while guaranteeing fast, accessible, fully functional shopping even on devices without WebGL support (`[CONFIRMED]`).

This is **not** a generic ecommerce template (`[CONFIRMED]`). Sarees carry unique merchandising, visual, cultural, and operational realities compared to standard apparel:
- Unstitched drape length (typically 5.5 m saree + 0.8 m unstitched blouse piece) vs. pre-stitched/ready-to-wear variants (`[ASSUMPTION]` — confirm exact catalogue mix with client).
- Region, craft, weave, zari, border, pallu, fabric purity, and artisan provenance matter deeply to high-intent buyers.
- Texture sheen, translucency (organza/chiffon/tissue), silk luster (Kanjeevaram/Banarasi), and border/pallu fall cannot be judged solely from flat thumbnails — motivating **targeted 3D showcase + macro photography**.
- Unique or low-stock heirloom pieces are often **shared across online orders and walk-in retail buyers**, making **auditable, race-safe inventory ledgers** mandatory even before any POS integration exists (`[CONFIRMED]`).

---

## 2. Project Status & Phase Scope

| Aspect | Status |
| :--- | :--- |
| Current Workspace (`d:\Downloads\RANGOLI`) | Empty prior to Phase 1 documentation (`[CONFIRMED]`) |
| Current Phase | Phase 1 of 8 — Foundation & Requirements (`[CONFIRMED]`) |
| Application Code / Package Installs | **Not started** (prohibited in Phase 1) (`[CONFIRMED]`) |
| Existing Client Brand Assets / Catalogue | **Not provided yet** (`[PENDING CLIENT INPUT]`) |
| Physical Store POS System | **Unconfirmed** — do not assume API/POS exists (`[CONFIRMED]`) |
| Production Credentials (Supabase, Razorpay, Vercel, Email) | **Not provided yet** (`[PENDING CLIENT INPUT]`) |

---

## 3. Core Strategic Objectives

1. **Elevate Digital Craft & Trust** (`[CONFIRMED]`): Present sarees with luxury editorial restraint, authentic photography, transparent weave/care metadata, and interactive 3D inspection on flagship SKUs so online buyers feel confident purchasing high-value pieces.
2. **Enable Reliable Indian Ecommerce** (`[CONFIRMED]`): Support INR pricing, GST-compliant invoicing metadata, Indian address structures (PIN code, state, landmark), Razorpay online payments (UPI, cards, netbanking, wallets), and server-verified order lifecycles.
3. **Bridge Online & Physical Retail Safely** (`[CONFIRMED]`): Provide physical-store discovery, appointment/visit guidance, click-and-collect/reserve-in-store options (subject to client confirmation), and an **auditable stock movement ledger** separating online warehouse/reserved/physical-store stock.
4. **Guarantee Inclusive Performance** (`[CONFIRMED]`): Deliver complete browse-to-checkout functionality without WebGL, strong mobile performance across mid-range Indian Android devices and 4G networks, and WCAG 2.1 AA accessibility compliance.
5. **Operate with Enterprise-Grade Security** (`[CONFIRMED]`): Enforce server-side payment verification, HMAC-verified webhooks, strict Supabase Row Level Security (RLS), role-protected admin operations, and DPDP Act 2023-aligned customer privacy controls.

---

## 4. Confirmed Non-Negotiable Principles

| # | Principle | Classification |
| :--- | :--- | :--- |
| P1 | INR currency and Indian ecommerce/tax/address context | `[CONFIRMED]` |
| P2 | Multiple saree categories and curated collections supported | `[CONFIRMED]` |
| P3 | Product images must be genuine and accurately linked to their exact SKU (no mismatched stock/placeholders in production) | `[CONFIRMED]` |
| P4 | Zero fabricated business facts, credentials, addresses, or fake catalogue records | `[CONFIRMED]` |
| P5 | Physical-store inventory integration must be investigated; never assume an existing POS | `[CONFIRMED]` |
| P6 | Every online and offline stock change must be recorded in an immutable, auditable movement ledger | `[CONFIRMED]` |
| P7 | Payment status is strictly verified server-side (signature + webhook reconciliation) | `[CONFIRMED]` |
| P8 | Full ecommerce journey must function cleanly without WebGL | `[CONFIRMED]` |
| P9 | 3D assets must be Draco/KTX2 optimized with lazy loading and mobile fallbacks | `[CONFIRMED]` |
| P10 | Admin tools must be protected by authenticated RBAC + RLS + server checks | `[CONFIRMED]` |
| P11 | Customer PII and order/payment data must never be exposed via public DB access | `[CONFIRMED]` |

---

## 5. High-Level Platform Summary

- **Frontend / Web App:** Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + shadcn/ui (`[RECOMMENDATION]` — verified in [SYSTEM_ARCHITECTURE.md](../architecture/SYSTEM_ARCHITECTURE.md))
- **3D & Motion:** Three.js + React Three Fiber v9 + Drei v10 + Blender 4.5/5.2 LTS pipeline; Motion (`motion/react`) for UI micro-interactions + GSAP (`@gsap/react`) for editorial scroll choreography (`[RECOMMENDATION]`)
- **Backend / Data / Auth / Storage:** Supabase PostgreSQL with RLS, Supabase Auth (`@supabase/ssr`), Supabase Storage (`[RECOMMENDATION]`)
- **Payments:** Razorpay Node SDK + server-side HMAC signature & webhook verification (`[RECOMMENDATION]`)
- **Hosting & Quality:** Vercel + Vitest + Playwright (`[RECOMMENDATION]`)

---

## 6. Key Open Blockers Requiring Client Input

Before Phase 2/3 implementation locks business logic, the client must supply legal entity details, GSTIN, physical store address/hours/POS status, verified saree catalogue and genuine photography, shipping/return policies, branding assets (logo, color preferences), and Razorpay/Supabase/Vercel ownership details. Full tracker: [SCOPE_AND_ASSUMPTIONS.md §5](SCOPE_AND_ASSUMPTIONS.md).
