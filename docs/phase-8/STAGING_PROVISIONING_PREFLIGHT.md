# RANGOLI — Staging Provisioning Preflight (Read-Only)

**Workspace:** `D:\Downloads\RANGOLI`  
**Date:** 2026-12-20  
**Mode:** STRICT READ-ONLY — zero deployments, zero cloud mutations, zero secret values printed, zero Git changes made.  
**Verdict:** **BLOCKED FOR STAGING PROVISIONING** until Git repository initialization, cloud CLI/dashboard access, staging Supabase (`ap-south-1`), Vercel (`bom1`) project/plan, and Razorpay Test Mode (`rzp_test_*`) credentials are provided and explicitly authorized.

---

## 1. Current Environment Status

| Item | Observed Value | Status |
| --- | --- | :---: |
| Node.js (Local) | `v26.12.1` | WARN — differs from pinned `24` LTS |
| npm | `11.20.0` | OK |
| `.nvmrc` / `.node-version` | `24` / `24` | OK |
| `package.json` `engines.node` | `>=24.15.0 <25` | OK (Vercel honours Node 24 LTS pin) |
| `package-lock.json` | Present | OK (reproducible installs) |
| `.env*` files on disk | **Only `.env.example`** (`2247` bytes) | OK (no leaked local secrets) |
| Stray cert/key files (`*.pem`, `*.key`, `*.p12`, `*.pfx`) | **None found** | OK |
| `git` CLI | Found (`C:\Program Files\Git\cmd\git.exe`) | OK |
| `node` / `npm` / `npx` CLIs | Found | OK |
| `vercel` CLI | **NOT_FOUND** | MISSING |
| `supabase` CLI | **NOT_FOUND** | MISSING |
| `gh` CLI | **NOT_FOUND** | MISSING |
| `docker` / `psql` CLIs | **NOT_FOUND** | MISSING (not required for remote staging) |

### Environment Variable Presence Check (Names ONLY — Zero Values Inspected)
- `npm run env:check` (`local`): exit `0` — Preview Mode safe, Razorpay live guard safe.
- `node scripts/check-env.mjs staging`: exit **`1`** (expected before provisioning).
- **All 14 tracked env vars are currently `UNSET`** in the process environment:
  - `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
  - `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAY_MODE`, `RAZORPAY_ALLOW_LIVE`
  - `CRON_SECRET`
  - `RANGOLI_SELLER_STATE_CODE`, `RANGOLI_SELLER_GSTIN`, `RANGOLI_TAX_ENABLED`, `RESEND_API_KEY`

---

## 2. Git Readiness

- **`.git` directory:** **ABSENT** (`NO_GIT_REPO`). No branches, commits, or remotes exist yet.
- **`.gitignore`:** Verified hardened — ignores `node_modules/`, `.next/`, `coverage/`, `playwright-report/`, `test-results/`, **`.env`, `.env.*`** (with `!.env.example`), `*.pem`, `*.log`, `.vercel/`, `*.tsbuildinfo`, `*.blend`, `*.blend1`.
- **Blocker:** Must initialize Git (`git init`) and link an authorized private remote before Vercel Git-connected staging deployments can run.

---

## 3. Vercel Readiness

- **`.vercel/` directory:** **ABSENT** (no project linked).
- **`vercel.json`:** Present and valid:
  - `framework`: `"nextjs"`
  - `regions`: `["bom1"]` (Mumbai — co-located with Supabase `ap-south-1`)
  - `crons`: `[{ "path": "/api/cron/release-reservations", "schedule": "*/5 * * * *" }]`
- **Build Configuration:** `next build` (Turbopack, Next.js `16.5.3`, React `19.3.1`, TypeScript `6.0.3`, `23` routes) previously passed cleanly with exit `0`.
- **Node.js 24 Compatibility:** Vercel automatically selects Node `24.x` from `engines.node` (`>=24.15.0 <25`) + `.nvmrc` (`24`). Local dev runs `v26.12.1` (causes a harmless SSR `localStorage` ExperimentalWarning; switch to Node 24 LTS via `fnm`/`nvm-windows` if exact parity with Vercel is desired).
- **Important Vercel Cron Plan Caveat:**
  - `*/5 * * * *` (every 5 minutes) requires **Vercel Pro** (or Enterprise). **Vercel Hobby** restricts Cron Jobs to **once per day** and rejects sub-daily schedules during deployment!
  - Either provision Staging/Production on **Vercel Pro**, OR trigger `POST /api/cron/release-reservations` externally every 5 minutes using `Authorization: Bearer <CRON_SECRET>` from a compliant scheduler and remove the sub-daily entry from `vercel.json`.
- **Cron Authentication:** Endpoint supports both `GET` (Vercel Cron) and `POST` (external schedulers) and verifies `Authorization: Bearer <CRON_SECRET>` with constant-time `crypto.timingSafeEqual` (`CRON_SECRET` must be `>= 24` chars).

---

## 4. Supabase Readiness

- **`supabase/config.toml`:** Present, set strictly to `project_id = "rangoli-local"` (zero remote project linked; `site_url = "http://localhost:3000"`, `additional_redirect_urls = ["http://localhost:3000/auth/callback"]`).
- **Ordered SQL Migrations (7 files in `supabase/migrations/`):**
  1. `20261219000100_extensions_and_types.sql` (`2,367` bytes)
  2. `20261219000200_identity_and_roles.sql` (`8,064` bytes)
  3. `20261219000300_catalog_and_stores.sql` (`11,730` bytes)
  4. `20261219000400_inventory_and_ledger.sql` (`23,020` bytes)
  5. `20261219000500_commerce_tables.sql` (`12,517` bytes)
  6. `20261219000600_rls_policies.sql` (`11,880` bytes)
  7. `20261219000700_storage_buckets.sql` (`2,788` bytes)
- **Migration Status:** Tested locally against embedded PostgreSQL (**PGlite**, 32 tables RLS-enabled + atomic RPCs + storage policies); **NOT applied to any remote cloud instance.**
- **Staging Redirect URLs Required:** Once staging URL is assigned, add `https://<staging-url>/auth/callback` to Supabase Auth **Redirect URLs** and update **Site URL** in the Staging dashboard (never rely on localhost `config.toml` in cloud).

---

## 5. Razorpay Test Mode Readiness

- **Safety Guard Verified:** `src/lib/integrations/razorpay.ts` enforces `RAZORPAY_MODE=test` and `RAZORPAY_ALLOW_LIVE=false` by default and hard-blocks `rzp_live_*` prefixes.
- **Webhook Readiness:** `POST /api/webhooks/razorpay` reads raw body (`request.text()`), validates `x-razorpay-signature` via `crypto.timingSafeEqual`, and deduplicates `x-razorpay-event-id` via `webhook_events.event_id` UNIQUE.
- **Current Blocker:** No `rzp_test_*` key ID, secret, or webhook signing secret is configured. All payment creation/verification routes safely fail closed (`503 CONFIG_REQUIRED`).

---

## 6. Missing Credentials & Client Inputs (Cross-Checked Against Phase 8 Checklists)

Reviewed `docs/phase-8/PRODUCTION_LAUNCH_CHECKLIST.md` and `docs/phase-8/CLIENT_INPUT_CHECKLIST.md`:
- **Required for Staging:**
  - Authorized private Git remote URL.
  - Supabase Staging project ref (`ap-south-1`), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
  - Vercel project & plan confirmation (Pro for 5-min Cron, or alternate external cron trigger).
  - Razorpay Test Mode `NEXT_PUBLIC_RAZORPAY_KEY_ID` (`rzp_test_*`), `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.
  - Generated `CRON_SECRET` (`>= 24` random chars).
- **Still Pending From Client (`Q-01`–`Q-17`, non-blocking for initial technical staging, mandatory before Production):**
  - Brand SVG logo, registered legal entity & Grievance Officer, flagship store address/hours/phone, CA-verified GSTIN/state/HSN/GST rates, real SKUs/prices/opening stock, genuine multi-angle photography, shipping/COD/return policies, official social profiles, final domain, and Blender `.glb` saree models.

---

## 7. Security & Configuration Concerns to Verify Before Staging Deploy

1. **Vercel Plan vs Cron Schedule (`HIGH` Deploy Risk):** Deploying `vercel.json` as-is (`*/5 * * * *`) onto a **Vercel Hobby** plan will fail deployment. Confirm Vercel Pro or swap to an external authenticated `POST` scheduler.
2. **In-Memory Rate Limiter (`MEDIUM`):** `src/lib/security/rate-limit.ts` works on single local instances only; plan Upstash Redis or Vercel WAF before high-traffic staging/production load testing.
3. **Preview Noindex Active (`OK` for Staging):** Keep `robots: { index: false, follow: false }` enabled throughout Staging so search engines never index staging URLs.
4. **Never Run `supabase/seed.sql` on Production** (only use safe staging fixtures if approved).
5. **Email Auth Delivery (`MEDIUM`):** Supabase default SMTP has strict rate limits; configure Resend SMTP before running multi-user QA on staging.

---

## 8. Exact Execution Order (Wait for Explicit Authorization!)

1. Confirm **Git remote** URL and initialize local Git repository (`git init`, initial commit, push to private repo).
2. Confirm **Vercel plan** (Pro vs Hobby cron adjustment) and link/create Vercel **Staging** project (`bom1`).
3. Create authorized **Supabase Staging** project in **`ap-south-1` (Mumbai)** (separate from Production!).
4. Install/authenticate `supabase` CLI (via `npx supabase login`) and run migration review + `npx supabase link --project-ref <STAGING_REF>` + `npx supabase db push`.
5. Configure Supabase Staging Auth `Site URL` + `Redirect URLs` (`https://<staging-url>/auth/callback`).
6. Set all Staging env vars in Vercel Dashboard (`RAZORPAY_MODE=test`, `RAZORPAY_ALLOW_LIVE=false`, `RANGOLI_TAX_ENABLED=false`).
7. Verify env readiness (`node scripts/check-env.mjs staging` returns exit `0`).
8. Deploy **Staging** via Vercel Git integration (Preview/Staging branch — NOT Production domain).
9. Register Razorpay **Test Mode** webhook at `https://<staging-url>/api/webhooks/razorpay` for subscribed events.
10. Verify `GET https://<staging-url>/api/health`, run Playwright E2E against staging URL, test one Razorpay test-card payment + webhook + cancellation + expiry cron.

---

## 9. Preflight Checklist

### Completed (Local / Read-Only)
- [x] Verified `.gitignore` blocks `.env`, `.env.*`, `.vercel/`, and `*.pem` (keeping `!.env.example`).
- [x] Confirmed zero secret env files or stray cert/key files exist in workspace.
- [x] Confirmed `package-lock.json`, `.nvmrc` (`24`), `.node-version` (`24`), and `engines.node` (`>=24.15.0 <25`).
- [x] Verified `vercel.json` (`bom1` + Cron) and `GET`/`POST` `CRON_SECRET` Bearer auth.
- [x] Confirmed all 7 ordered SQL migrations present under `supabase/migrations/`.
- [x] Confirmed Razorpay Test Mode guard defaults (`test`, `allowLive=false`) and zero live keys present.
- [x] Verified preview `noindex, nofollow` protection remains active.
- [x] Verified `docs/phase-8/PRODUCTION_LAUNCH_CHECKLIST.md` & `CLIENT_INPUT_CHECKLIST.md`.

### Blocked (External Prerequisites / Authorization Missing)
- [ ] Git repository not initialized / no private remote linked.
- [ ] Vercel CLI/project not linked & Vercel Pro vs Hobby plan unconfirmed (5-min cron compatibility).
- [ ] Supabase CLI/staging project (`ap-south-1`) credentials not provisioned.
- [ ] Razorpay Test Mode (`rzp_test_*`) keys & webhook secret not provisioned.
- [ ] `CRON_SECRET` not generated/configured.

### Pending (Client & Production Inputs — After Technical Staging)
- [ ] Optional local Node downgrade/switch from `v26.12.1` → `24.x` LTS for strict parity.
- [ ] Client legal, GSTIN/HSN, store, shipping, COD, return, media & 3D `.glb` inputs (`Q-01`–`Q-17`).
- [ ] Resend SMTP / domain DNS + Upstash Redis / Sentry setup before Production launch.
