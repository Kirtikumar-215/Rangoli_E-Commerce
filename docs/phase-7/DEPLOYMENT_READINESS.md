# RANGOLI — Phase 7 Deployment Readiness Plan

## Recommendation
**APPROVED FOR STAGING PROVISIONING · HOLD FOR PRODUCTION LAUNCH.**

## 1. Environment Separation
- Maintain completely separate **Staging** and **Production** projects for Supabase (`ap-south-1`), Vercel (`bom1` Mumbai), and Razorpay (`rzp_test_*` vs `rzp_live_*`).
- Never use production keys in local `.env.local` or Preview Deployments.

## 2. Migration Deployment Procedure
1. Link CLI strictly to **authorized Staging** ref: `npx supabase link --project-ref <STAGING_REF>`
2. Apply ordered migrations: `npx supabase db push`
3. Verify 32 tables have RLS enabled & zero unexpected grants.
4. Do **NOT** run `supabase/seed.sql` on Production.

## 3. Webhook & Cron Deployment
- Register Razorpay **Test Mode** webhook at `https://<staging-domain>/api/webhooks/razorpay` with signing secret matching `RAZORPAY_WEBHOOK_SECRET`.
- Schedule `POST /api/cron/release-reservations` every 5 minutes with `Authorization: Bearer <CRON_SECRET>`.

## 4. Monitoring, Backups & Rollback
- **Health Probe:** Monitor `GET /api/health` (returns `200`, non-secret checks).
- **Backups:** Enable Supabase PITR + automated daily PostgreSQL backups prior to launch.
- **Distributed Rate Limiting:** Upgrade `src/lib/security/rate-limit.ts` to Upstash Redis / Vercel WAF before high-traffic launch.
- **Rollback Plan:** Promote previous immutable Vercel deployment; keep additive DB migrations backward-compatible; toggle `RAZORPAY_ALLOW_LIVE=false` immediately if any payment anomaly occurs.
