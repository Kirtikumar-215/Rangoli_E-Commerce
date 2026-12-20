# RANGOLI — Vercel Hobby External Scheduler Guide

**Target Endpoint:** `https://<YOUR_VERCEL_DOMAIN>/api/cron/release-reservations`  
**Recommended External Scheduler:** [cron-job.org](https://cron-job.org/) (free tier supports 1–5 minute intervals and custom HTTP headers)  
**Why External?** Official Vercel documentation limits legacy `vercel.json` Cron Jobs on the **Hobby** plan to **once per day** and fails deployment on sub-daily schedules (such as `*/5 * * * *`). Removing `crons` from `vercel.json` keeps Hobby deployments passing while running reservation expiry cleanup approximately every **5 minutes**.

---

## 1. Exact Request Configuration

| Setting | Value |
| --- | --- |
| **URL** | `https://<YOUR_VERCEL_DOMAIN>/api/cron/release-reservations` *(replace with Staging or Production HTTPS URL — NEVER put any secret in query parameters!)* |
| **HTTP Method** | `GET` *(endpoint also accepts `POST` identically)* |
| **Required Header** | `Authorization: Bearer <CRON_SECRET>` |
| **Schedule** | Every **5 minutes** (`*/5 * * * *`, UTC) |
| **Request Timeout** | **15 seconds** (Hobby functions execute short bursts; see timeout note in `CRON_SECURITY_REVIEW.md`) |
| **Expected Healthy Response** | HTTP `200 OK` JSON: `{"checked":0,"released":0,"reconciled":0}` (`Cache-Control: no-store`) |
| **Auth Failure Response** | HTTP `401 Unauthorized` JSON: `{"error":"Unauthorized"}` |

> [!CAUTION]
> **NEVER** place `CRON_SECRET` inside:
> - A URL query string (`?token=...`)
> - Any Git commit, source file, `.env.example`, or documentation
> - Client-side browser code (`NEXT_PUBLIC_*`)

---

## 2. Step-by-Step Setup on `cron-job.org`

1. **Generate `CRON_SECRET` (do NOT commit or share in chat):**
   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```
   Copy the generated string (`>= 24` chars; recommended `43` chars from 32 random bytes).
2. **Store `CRON_SECRET` in Vercel:**
   - Open Vercel Project → **Settings** → **Environment Variables**.
   - Add `CRON_SECRET` strictly to the **Preview/Staging** (and later **Production**) environment. Keep values separate between Staging and Production!
   - Redeploy so the serverless route picks up the new env var.
3. **Create the Cron Job in `cron-job.org`:**
   - **Title:** `RANGOLI Staging — Release Expired Reservations`
   - **URL:** `https://<YOUR_STAGING_DOMAIN>/api/cron/release-reservations`
   - **Schedule:** Every **5 minutes** (`*/5 * * * *`)
   - **Request Method:** `GET`
   - **Headers (Advanced tab):**
     - Name: `Authorization`
     - Value: `Bearer <YOUR_CRON_SECRET>`
   - **Timeout:** `15` seconds *(or highest allowed on free tier up to `30s`)*
4. **Enable Failure Monitoring / Notifications:**
   - Enable email/webhook notifications for:
     - **Non-2xx HTTP status** (e.g., `401`, `500`, `504` timeout)
     - **Failed after 2–3 consecutive runs** (avoids single-blip noise while catching real outages within ~10–15 minutes)
   - Optionally disable auto-disable after transient errors, or re-enable immediately after resolving an outage.
5. **Test Safely Once Staging Exists (Manually):**
   - Click **Test run** inside `cron-job.org` (expect `200 OK`).
   - Run an unauthenticated check from your terminal (expect `401`):
     ```powershell
     curl.exe -i https://<YOUR_STAGING_DOMAIN>/api/cron/release-reservations
     ```

---

## 3. Alternative Free Scheduler Option: GitHub Actions
If you prefer keeping scheduling inside GitHub (note: GitHub Actions scheduled workflows have minimum 5-min intervals and occasional jitter under load):
- Store `CRON_URL` and `CRON_SECRET` strictly as **GitHub Repository Secrets** (never inline in YAML).
- Trigger `curl -fsS -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}" "${{ secrets.CRON_URL }}"` on `schedule: [{ cron: '*/5 * * * *' }]`.
- **`cron-job.org` is recommended over GitHub Actions** for more consistent 5-minute timing and lower overhead.

---

## 4. Vercel Hobby Trade-Offs & Notes
- **Vercel Deployment Protection:** If Vercel Preview Authentication / Password Protection is enabled on Staging, an external scheduler will receive `401` from Vercel's edge gate unless you configure a Vercel Automation Bypass secret (or use a dedicated unprotected staging custom alias whose sensitive routes remain auth-gated — note `/api/cron/release-reservations` is already protected by `CRON_SECRET`).
- **Vercel Schedules Beta:** Vercel also offers a **Schedules (Public Beta)** feature on Hobby (min 15-min interval, 15-min jitter, 5,000 runs/month cap). Because RANGOLI targets **~5-minute** cleanup windows against 15-minute checkout holds, `cron-job.org` remains the better fit.
- **Rotation:** Rotate `CRON_SECRET` periodically: update Vercel env → redeploy → update `cron-job.org` header immediately.

---

## 5. Final Verification Status (2026-12-20)

| Check | Result |
| --- | :---: |
| `npm run lint` (`eslint .`) | **PASS** (`0` errors, `0` warnings) |
| `npm run typecheck` (`tsc --noEmit`) | **PASS** (exit `0`) |
| `npm run test` (`vitest run`) | **PASS** (**`10/10` files, `50/50` tests passed**, incl. `phase8-cron-hobby.test.ts` + PGlite DB suites) |
| `npm run build` (`next build`) | **PASS** (exit `0`, `23` routes compiled cleanly) |
| Secret & Env Hygiene | **PASS** (zero secrets in code, docs, or Git; `vercel.json` contains no sub-daily `crons`) |
| External Live Invocation | **PENDING** (awaiting authorized Staging Supabase + Vercel Hobby deployment) |
