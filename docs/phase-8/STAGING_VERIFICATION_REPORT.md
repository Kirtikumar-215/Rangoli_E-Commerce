# RANGOLI — Staging Verification Report

## Status: **BLOCKED (Awaiting Authorized Cloud Credentials & CLI)**

Inspected workspace directly:
- `.env`, `.env.local`, `.env.staging`, `.env.production`: **None present.**
- `vercel` CLI: **NOT_FOUND.**
- `supabase` CLI: **NOT_FOUND.**
- `git`: Present (`C:\Program Files\Git\cmd\git.exe`), but workspace is **not yet initialized as a Git repository**.

## Exact Steps to Unblock Staging Verification
1. **Initialize Git & Push Private Repo:**
   ```bash
   git init
   git add .
   git commit -m "chore: rangoli phases 1-8 handover baseline"
   git remote add origin <AUTHORIZED_PRIVATE_REPO_URL>
   git push -u origin main
   ```
2. **Provision Authorized Supabase Staging Project (`ap-south-1`):**
   - Apply the 7 ordered migrations via `npx supabase link --project-ref <STAGING_REF>` + `npx supabase db push`.
   - Confirm all 32 tables show RLS enabled in Supabase Dashboard.
3. **Provision Vercel Staging Project (`bom1`):**
   - Import repo; configure env vars per `ENVIRONMENT_SETUP_GUIDE.md` (`RAZORPAY_MODE=test`, `RAZORPAY_ALLOW_LIVE=false`).
   - Run `node scripts/check-env.mjs staging` before enabling live traffic.
4. **Register Razorpay Test Mode Webhook:**
   - Point Dashboard (Test Mode) → `https://<staging-url>/api/webhooks/razorpay` for `order.paid`, `payment.authorized`, `payment.captured`, `payment.failed`, `refund.processed`, `refund.failed`.
5. **Execute Staging Smoke Checks:**
   - `GET https://<staging-url>/api/health` → `200 OK`, `supabaseConfigured: true`, `razorpayMode: 'test'`.
   - Run Playwright against staging URL (`BASE_URL=https://<staging-url> npx playwright test`) plus one end-to-end Razorpay test-card payment, webhook delivery check, cancellation, and expiry cron run.
