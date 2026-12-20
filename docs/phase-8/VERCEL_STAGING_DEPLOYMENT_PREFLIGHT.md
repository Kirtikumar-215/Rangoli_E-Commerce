# RANGOLI — Vercel Hobby Staging Deployment Preflight

**Workspace:** `D:\Downloads\RANGOLI`  
**Date:** 2026-12-20  
**GitHub Repository:** `https://github.com/Kirtikumar-215/Rangoli_E-Commerce` (Private)  
**Supabase Staging:** `rangoli-staging` (`dtrayquoejqjnnnyytkb`, region `eu-west-2` — London)  
**Mode:** STRICT READ-ONLY — **zero deployments, zero Supabase mutations, zero Razorpay Live activation, zero secret exposures, zero Git commits/pushes.**

**Verdict:** **READY FOR VERCEL HOBBY STAGING IMPORT & ENV CONFIGURATION** *(with 3 non-blocking pre-image/latency notes documented below; commit pending local staging doc edits separately when ready)*.

---

## 1. Git Status & Recent Commits

- **Branch / Remote:** `main` tracking `origin/main` (`https://github.com/Kirtikumar-215/Rangoli_E-Commerce.git`)
- **Recent Commits:**
  - `5044ccf` — `feat: support external reservation scheduler on Vercel Hobby` *(pushed & verified on `origin/main`)*
  - `a9cdd09` — `docs: add Git setup report`
  - `69c4703` — `chore: initialize RANGOLI ecommerce platform`
- **Uncommitted Local Changes (Preserved Untouched):**
  - `M .gitignore` (added `supabase/.temp/`)
  - `M supabase/config.toml` (updated `major_version = 16` → `17`)
  - `?? docs/phase-8/SUPABASE_STAGING_CONNECTION_REPORT.md`
  *(Note: Vercel deploys from `origin/main` commit `5044ccf` — already includes Hobby `vercel.json` with no `crons`! The 3 local files above do not affect the Vercel runtime build, though committing them keeps repo docs current.)*

---

## 2. Supabase Remote Migrations Check (Live Verified)

Executed `npx --yes supabase migration list --remote` → **`exit 0`**:
- **Target:** `rangoli-staging` (`dtrayquoejqjnnnyytkb`)
- **All `7 / 7` migrations confirmed applied (`local === remote`):**
  1. `20261219000100_extensions_and_types.sql`
  2. `20261219000200_identity_and_roles.sql`
  3. `20261219000300_catalog_and_stores.sql`
  4. `20261219000400_inventory_and_ledger.sql`
  5. `20261219000500_commerce_tables.sql`
  6. `20261219000600_rls_policies.sql`
  7. `20261219000700_storage_buckets.sql`

---

## 3. Environment Variables Required in Vercel (Staging)

Reviewing `.env.example` (only `.env.example` exists on disk; zero actual `.env*` secrets):

### Required Now for Staging Connection
| Variable | Scope | Expected Staging Value / Format |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public | `https://<your-vercel-staging-domain>` *(set after first deploy URL is known, then redeploy)* |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | `https://dtrayquoejqjnnnyytkb.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Staging anon / publishable key from `rangoli-staging` API settings |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-Only** | Staging service-role key *(never `NEXT_PUBLIC_`)* |
| `CRON_SECRET` | **Server-Only** | Fresh random string **`>= 24` chars** (recommended `32` bytes base64url) |
| `RAZORPAY_MODE` | **Server-Only** | `test` |
| `RAZORPAY_ALLOW_LIVE` | **Server-Only** | `false` |
| `RANGOLI_TAX_ENABLED` | **Server-Only** | `false` *(until CA confirms GSTIN & HSN rates)* |

### Add When Razorpay Test Mode Keys Are Ready
| Variable | Scope | Expected Staging Value / Format |
| --- | --- | --- |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Public | Must start with **`rzp_test_`** |
| `RAZORPAY_KEY_SECRET` | **Server-Only** | Matching Test Mode secret |
| `RAZORPAY_WEBHOOK_SECRET` | **Server-Only** | Test Mode webhook signing secret |

### Leave Blank on Staging Until Approved
- `RANGOLI_SELLER_STATE_CODE`, `RANGOLI_SELLER_GSTIN`
- `RESEND_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `SENTRY_DSN`

### Live-Credential Safety Guard
- `src/lib/integrations/razorpay.ts` hard-blocks any `rzp_live_*` key unless **both** `RAZORPAY_MODE=live` **and** `RAZORPAY_ALLOW_LIVE=true` are set.
- `SUPABASE_SERVICE_ROLE_KEY` and Razorpay secrets are restricted strictly to `import 'server-only'` modules and server Route Handlers.
- `rangoli-staging` is the **only** project in the Supabase account — zero production Supabase credentials exist to accidentally reuse.

---

## 4. Next.js 16, Node.js 24 & Vercel Hobby Configuration

| Setting | Verified Value | Status |
| --- | --- | :---: |
| Next.js / React / TS | `16.5.3` / `19.3.1` / `6.0.3` (Turbopack) | **OK** |
| Node.js Pin (`.nvmrc` / `.node-version` / `engines.node`) | `24` / `24` / `>=24.15.0 <25` | **OK** *(Vercel selects Node 24.x; local is `v26.12.1`)* |
| `vercel.json` `framework` | `"nextjs"` | **OK** |
| `vercel.json` `regions` | `["bom1"]` (Mumbai) | **OK** *(Note: see latency note below)* |
| `vercel.json` `crons` | **Removed (`undefined`)** | **OK (Hobby-safe — no build failure!)** |
| Install Command | Default (`npm install` using committed `package-lock.json`) | **OK** *(do NOT add `--force` or `--legacy-peer-deps`)* |
| Build Command | Default (`next build`) | **OK** *(previously verified exit `0`, `23` routes)* |
| Output Directory | Default (`.next` — Next.js auto-detected) | **OK** |

### Real Configuration Findings to Note (Non-Blocking for Initial Deploy)
1. **Missing `images.remotePatterns` in `next.config.ts` (`MEDIUM` before uploading real Storage images):**
   - `next.config.ts` sets `formats: ['image/avif', 'image/webp']` and `qualities: [75, 85, 90]`, with **no `remotePatterns`** yet.
   - Initial staging deploy works cleanly with local `public/images/` assets. Once real images are served from Supabase Storage (`dtrayquoejqjnnnyytkb.supabase.co/storage/v1/object/public/**`), add `images.remotePatterns` in `next.config.ts`.
2. **Region Latency Pairing (`INFO`):**
   - `vercel.json` uses `bom1` (Mumbai) while `rangoli-staging` is in `eu-west-2` (London), adding ~110–140 ms per DB round-trip during staging tests. Functional as-is; optionally align staging to `lhr1` if optimizing staging latency.
3. **Vercel Preview/Deployment Protection vs. External Cron (`HIGH` for scheduler testing):**
   - On Vercel, if **Vercel Authentication / Password Protection** is enabled on the staging deployment, both `cron-job.org` and Razorpay Test Mode webhooks will receive `401` at the edge before reaching Next.js.
   - Configure **Protection Bypass for Automation** or selectively allow the webhook/cron paths on the staging deployment.

---

## 5. `/api/health` Behavior When Supabase Credentials Are Configured

Inspected `src/app/api/health/route.ts`:
- Returns HTTP `200 OK` with `Cache-Control: no-store` and JSON:
  ```json
  {
    "status": "ok",
    "checks": {
      "supabaseConfigured": true,
      "razorpayMode": "test",
      "razorpayConfigured": false,
      "taxConfigStatus": "pending_client_config",
      "shippingConfigStatus": "pending_client_config"
    }
  }
  ```
- **Zero secrets, internal URLs, or DB error messages are leaked.**
- *Important note:* `supabaseConfigured` verifies **env variable presence** (`NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`), **not** a live SQL `SELECT 1` round-trip. Verify real DB connectivity via live catalogue/auth checks after deployment.

---

## 6. Deployment Security & Auth Callback Requirements

- **HTTP Security Headers (Active via `next.config.ts` & `src/proxy.ts`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin`, `Strict-Transport-Security`, `Referrer-Policy`, `Permissions-Policy`.
- **Search Engine Protection:** `robots: { index: false, follow: false }` active in `src/app/layout.tsx` (prevents staging indexing!). `robots.txt` blocks `/admin`, `/account`, `/cart`, `/checkout`, `/api`.
- **Supabase Auth Callback Setup (Required After First Staging URL Is Issued):**
  - Open **Supabase Dashboard → `rangoli-staging` → Authentication → URL Configuration**.
  - Set **Site URL:** `https://<staging-vercel-domain>`
  - Add **Redirect URL:** `https://<staging-vercel-domain>/auth/callback`
- **External Scheduler Setup (After Deploy):**
  - Configure `cron-job.org` per `docs/phase-8/VERCEL_HOBBY_SCHEDULER_GUIDE.md` (`GET https://<staging-vercel-domain>/api/cron/release-reservations` + `Authorization: Bearer <CRON_SECRET>` every 5 min).

---

**Stopped cleanly after preflight report. Zero deployments, zero Supabase edits, zero Razorpay live activation, zero commits/pushes.**
