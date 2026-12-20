# RANGOLI — Staging Environment Configuration Preparation

**Workspace:** `D:\Downloads\RANGOLI`  
**Date:** 2026-12-20  
**Target Supabase:** `rangoli-staging` (`dtrayquoejqjnnnyytkb`, `eu-west-2` — London)  
**Live Vercel URL:** `https://rangoli-e-commerce.vercel.app/`  
**Mode:** STRICT READ-ONLY — **zero secret values read, printed, created, or modified; zero Vercel changes; zero Supabase modifications.**

---

## 1. Exact Environment Variable Contract (Verified Against `src/`)

Every `process.env.*` reference in `src/` was inspected directly:

| Variable Name | Scope | Required for Staging | Read By | Fail-Closed / Default Behavior |
| --- | :---: | :---: | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | **Public** | **Yes** | `src/lib/env.ts`, `src/config/site.ts` | Defaults to `http://localhost:3000` (`env.ts`) / `https://example.com` (`site.ts`). Set to `https://rangoli-e-commerce.vercel.app` (no trailing slash) |
| `NEXT_PUBLIC_SUPABASE_URL` | **Public** | **Yes** | `env.ts`, `service-role.ts`, `order-service.ts`, `catalog-adapter.ts` | `https://dtrayquoejqjnnnyytkb.supabase.co`; when absent, app stays cleanly in Preview Mode |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Public** | **Yes** | `env.ts`, `order-service.ts` | Zod `z.string().min(20)`. Put Supabase **Publishable** (`sb_publishable_...`) or legacy `anon` key **here** |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-Only** | **Yes** | `service-role.ts`, `order-service.ts` (`import 'server-only'`) | Zod `z.string().min(20)`. Throws if missing when called. Put Supabase **Secret** (`sb_secret_...`) or legacy `service_role` key **here** |
| `CRON_SECRET` | **Server-Only** | **Yes** | `src/app/api/cron/release-reservations/route.ts` | Rejects **all** calls (`401`) if absent or `< 24` chars; verified via `crypto.timingSafeEqual` |
| `RAZORPAY_MODE` | **Server-Only** | **Yes** | `src/lib/integrations/razorpay.ts` | Defaults to `'test'`. Set explicitly to **`test`** |
| `RAZORPAY_ALLOW_LIVE` | **Server-Only** | **Yes** | `src/lib/integrations/razorpay.ts` | Defaults to `'false'`. Set explicitly to **`false`** |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | **Public** | Later (Test Mode) | `src/lib/integrations/razorpay.ts` | Must start with **`rzp_test_`**. Any `rzp_live_` key is **hard-blocked** |
| `RAZORPAY_KEY_SECRET` | **Server-Only** | Later (Test Mode) | `src/lib/integrations/razorpay.ts` | Absent → `503 CONFIG_REQUIRED` |
| `RAZORPAY_WEBHOOK_SECRET` | **Server-Only** | Later (Test Mode) | `razorpay.ts`, `webhooks/razorpay/route.ts` | Absent → `503 CONFIG_REQUIRED` |
| `RANGOLI_TAX_ENABLED` | **Server-Only** | Leave `false` | `src/lib/orders/pricing.ts` | Defaults to `'false'` (`pending_client_config`, ₹0 guessed) |
| `RANGOLI_SELLER_STATE_CODE` | **Server-Only** | Leave blank | `src/lib/orders/pricing.ts` | Blank → GST stays `pending_client_config` |
| `RANGOLI_SELLER_GSTIN` | **Server-Only** | Leave blank | `pricing.ts`, `invoice/page.tsx` | Blank → invoice labelled `Proforma Invoice (GST Pending)` |

*(Optional future variables commented in `.env.example`: `RESEND_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `SENTRY_DSN`.)*

---

## 2. Supabase Key Format Compatibility (`sb_publishable_` / `sb_secret_` vs. Legacy)

Verified against installed packages (`@supabase/supabase-js@2.120.1`, `@supabase/ssr@0.12.7`) and code:
- **New Publishable (`sb_publishable_...`) & Secret (`sb_secret_...`) keys:** **COMPATIBLE.** Neither `env.ts` nor `service-role.ts` assumes 3-segment JWT dot formatting — both validate strictly with `z.string().min(20)`.
- **Legacy `anon` & `service_role` JWT keys:** **COMPATIBLE** as well.
- **Exact Variable Names Required by Code:** Do **not** rename them to `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or `SUPABASE_SECRET_KEY` — enter them under:
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` ← `sb_publishable_...` (or legacy `anon`)
  - `SUPABASE_SERVICE_ROLE_KEY` ← `sb_secret_...` (or legacy `service_role`)
- **Session Handling Compatibility:**
  - `src/proxy.ts` uses `supabase.auth.getClaims()` for lightweight session refresh (recommended for SSR + new asymmetric JWT signing keys).
  - `src/lib/supabase/auth.ts` uses authoritative `supabase.auth.getUser()` for protected mutations & RBAC.
- **Browser Isolation:** `src/lib/supabase/browser.ts` strictly calls `requireSupabasePublicConfig()` (`url`, `anonKey`). `SUPABASE_SERVICE_ROLE_KEY` is protected by `import 'server-only'`.

---

## 3. Razorpay Test Mode Safety Verification

Confirmed directly inside `src/lib/integrations/razorpay.ts`:
- `RAZORPAY_MODE` defaults to `'test'`.
- `RAZORPAY_ALLOW_LIVE` defaults to `'false'`.
- Any key starting with `rzp_live_` returns `{ configured: false, mode: 'blocked' }` unless **both** `RAZORPAY_MODE=live` **and** `RAZORPAY_ALLOW_LIVE=true` are explicitly set.
- All create-order, verify-payment, and webhook routes **fail closed (`503 CONFIG_REQUIRED`)** when credentials are absent.

---

## 4. Supabase Auth Callback URL Configuration

Once Vercel env vars are entered and redeployed, update **Supabase Dashboard → `rangoli-staging` (`dtrayquoejqjnnnyytkb`) → Authentication → URL Configuration**:
- **Site URL:** `https://rangoli-e-commerce.vercel.app`
- **Additional Redirect URLs:**
  - `https://rangoli-e-commerce.vercel.app/auth/callback`
  - `http://localhost:3000/auth/callback` *(optional for local testing against staging)*

`src/app/auth/callback/route.ts` enforces strict open-redirect protection (blocks `//`, `/\`, CR/LF).

---

## 5. Staging-Only Environment Variable Checklist (For Vercel Dashboard)

Enter these in **Vercel → Project Settings → Environment Variables** (remember: **`NEXT_PUBLIC_*` changes require a redeploy** so Next.js bakes them into the build!):

- [ ] `NEXT_PUBLIC_SITE_URL` = `https://rangoli-e-commerce.vercel.app`
- [ ] `NEXT_PUBLIC_SUPABASE_URL` = `https://dtrayquoejqjnnnyytkb.supabase.co`
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` = *(staging `sb_publishable_...` or legacy `anon`)*
- [ ] `SUPABASE_SERVICE_ROLE_KEY` = *(staging `sb_secret_...` or legacy `service_role` — server-only)*
- [ ] `CRON_SECRET` = *(generate fresh random `>= 24` chars; store matching copy only in `cron-job.org`)*
- [ ] `RAZORPAY_MODE` = `test`
- [ ] `RAZORPAY_ALLOW_LIVE` = `false`
- [ ] `RANGOLI_TAX_ENABLED` = `false`
- [ ] *(Leave Razorpay keys blank until Test Mode `rzp_test_*` testing begins)*

---

## 6. Deployment & Code Changes Still Needed (Tracked)

1. **`next.config.ts` `images.remotePatterns`:** Add `dtrayquoejqjnnnyytkb.supabase.co` (`/storage/v1/object/public/**`) before rendering real images uploaded to Supabase Storage via `next/image`. (`src/lib/commerce/catalog-adapter.ts` builds Storage URLs directly from `NEXT_PUBLIC_SUPABASE_URL`.)
2. **Homepage `<title>` duplicate suffix:** Minor cosmetic fix in `src/app/(store)/page.tsx` (`"RANGOLI — ... | RANGOLI"`).
3. **Commit local staging prep files:** `.gitignore` (`supabase/.temp/`), `supabase/config.toml` (`major_version = 17`), and `docs/phase-8/` reports when ready.
4. **Empty live DB behavior note:** Once `supabaseConfigured: true` turns ON, `/shop` will query real PostgreSQL (currently **0** products/categories until authorized staging test products or real SKUs are added!). Verify graceful empty state after connecting.

---

**Stopped cleanly after preparing report. Zero secrets read/created/printed, zero Vercel changes, zero Supabase modifications.**
