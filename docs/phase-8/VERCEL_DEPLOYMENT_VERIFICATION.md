# RANGOLI — Live Vercel Deployment Verification (Read-Only)

**Deployment URL:** `https://rangoli-e-commerce.vercel.app/`  
**Date:** 2026-12-20  
**GitHub Repository:** `https://github.com/Kirtikumar-215/Rangoli_E-Commerce` (`main` @ `5044ccfc82da4b85ee335fcb96cba446c4e7aeaf`)  
**Supabase Staging Ref:** `rangoli-staging` (`dtrayquoejqjnnnyytkb`, `eu-west-2` — London)  
**Mode:** STRICT READ-ONLY — **zero env changes, zero redeployments, zero Supabase modifications, zero secret exposures, zero payment activations.**

---

## 1. Executive Summary

- The deployment at `https://rangoli-e-commerce.vercel.app/` is **live, healthy, serving from Vercel `bom1` (Mumbai)** with **all security headers active**, **zero console errors**, **zero failed network requests**, and **`noindex, nofollow`** protection enabled.
- **Data Mode:** **Preview / Sample Data ONLY** — live `/api/health` definitively confirms **`supabaseConfigured: false`**, **`razorpayMode: "test"`**, **`razorpayConfigured: false`**.
- **Environment Variables:** Staging Supabase credentials (`dtrayquoejqjnnnyytkb`) and Razorpay Test Mode keys are **NOT yet configured** on this live Vercel deployment.

---

## 2. Vercel Control-Plane Inspection Status (Honest Limitation)

| Check | Status | Details |
| --- | :---: | --- |
| Local `vercel` CLI | `NOT_FOUND` | Not installed on workstation |
| Local `.vercel/` link | `False` | Workspace is not linked to Vercel locally |
| Production vs. Preview assignment | **INFERRED (Dashboard Confirm Needed)** | `https://rangoli-e-commerce.vercel.app/` is the canonical project alias (typically assigned to Vercel **Production** environment tracking `main`); confirm directly in Vercel Dashboard → Deployments |
| Exact deployed Git commit SHA | **UNVERIFIABLE WITHOUT VERCEL API/CLI** | Live announcement bar text (`PREVIEW MODE · STAGING CREDENTIALS & CLIENT POLICIES PENDING`) matches the Phase 8 handover baseline (`69c4703`–`5044ccf`). Latest GitHub `origin/main` SHA is `5044ccfc82da4b85ee335fcb96cba446c4e7aeaf` — verify exact SHA in Vercel Dashboard |
| Vercel Dashboard env variable list | **UNVERIFIABLE WITHOUT VERCEL API/CLI** | Runtime `/api/health` proves Supabase public env and Razorpay keys are **absent** in this deployment |

---

## 3. Live `/api/health` Verification

`GET https://rangoli-e-commerce.vercel.app/api/health` → **HTTP `200 OK`** (`Cache-Control: no-store`, `X-Vercel-Id: bom1::bom1::...`):

```json
{
  "status": "ok",
  "checks": {
    "supabaseConfigured": false,
    "razorpayMode": "test",
    "razorpayConfigured": false,
    "taxConfigStatus": "pending_client_config",
    "shippingConfigStatus": "pending_client_config"
  }
}
```

- Zero secrets, internal URLs, or database errors exposed.

---

## 4. Security Headers & Route Status Codes

All verified live over HTTPS from `bom1`:
- `Strict-Transport-Security`: `max-age=63072000; includeSubDomains; preload`
- `X-Content-Type-Options`: `nosniff`
- `X-Frame-Options`: `DENY`
- `Cross-Origin-Opener-Policy`: `same-origin`
- `Referrer-Policy`: `strict-origin-when-cross-origin`
- `Permissions-Policy`: `camera=(), microphone=(), geolocation=()`
- `meta[name="robots"]` on `/`: **`noindex, nofollow`**

| Route | HTTP Status |
| --- | :---: |
| `/` | `200` |
| `/shop` | `200` |
| `/collections` | `200` |
| `/product/sample-burgundy-zari-silk` | `200` |
| `/cart` | `200` |
| `/checkout` | `200` |
| `/account` | `200` |
| `/account/orders` | `200` |
| `/admin` | `200` |
| `/wishlist` | `200` |
| `/robots.txt` | `200` |
| `/sitemap.xml` | `200` |

---

## 5. Live Headless Chromium Verification (Console, Network & Data Mode)

*(Note: Interactive Chrome remote debugging was unavailable for the browser subagent, so read-only headless Playwright Chromium ran against `https://rangoli-e-commerce.vercel.app/`.)*

| Route | Status | H1 | Preview Banner | Console Errors | Page Errors | Failed Reqs (`>=400`) | Observed State |
| --- | :---: | --- | :---: | :---: | :---: | :---: | --- |
| `/` | `200` | `Woven in Heritage, Draped for Today` | Yes | `0` | `0` | `0` | Preview Mode announcement bar + `noindex, nofollow` |
| `/shop` | `200` | `Saree Catalogue` | Yes | `0` | `0` | `0` | **`8 pieces`** illustrative sample catalogue |
| `/product/sample-burgundy-zari-silk` | `200` | `Sample Preview — Burgundy Zari Silk` | Yes | `0` | `0` | `0` | Sample PDP + **`Awaiting Client GLB`** 3D slot |
| `/cart` | `200` | `Shopping Bag` | Yes | `0` | `0` | `0` | Empty bag state |
| `/checkout` | `200` | `Checkout` | Yes | `0` | `0` | `0` | Empty bag state (guard working) |
| `/account` | `200` | `Sign In or Register` | Yes | `0` | `0` | `0` | Supabase not configured notice |

---

## 6. Minor Observation (Non-Blocking)
- Homepage `<title>` renders `"RANGOLI — Heritage Indian Sarees & Contemporary Drapes | RANGOLI"` (duplicated `| RANGOLI` suffix from root title template). Optional polish item for a future commit.

## 7. Next Action Required to Connect Staging
1. In **Vercel Dashboard → `rangoli-e-commerce` → Settings → Environment Variables**, enter staging values from `rangoli-staging` (`dtrayquoejqjnnnyytkb`): `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `RAZORPAY_MODE=test`, `RAZORPAY_ALLOW_LIVE=false`, `RANGOLI_TAX_ENABLED=false`.
2. Trigger a redeploy so `/api/health` flips to `supabaseConfigured: true`.
3. Add `https://rangoli-e-commerce.vercel.app/auth/callback` in **Supabase Dashboard → `rangoli-staging` → Authentication → URL Configuration**.
4. Configure `cron-job.org` `GET` schedule per `docs/phase-8/VERCEL_HOBBY_SCHEDULER_GUIDE.md`.
