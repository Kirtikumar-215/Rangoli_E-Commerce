# RANGOLI — Environment Setup Guide

## 1. Local Development (Preview Mode)
- Install **Node.js 24 LTS** (`>=24.15.0 <25`, pinned via `.nvmrc` and `.node-version`).
- Run `npm install` (never use `--force` or `--legacy-peer-deps`).
- Run `npm run env:check` (exits `0` in local preview mode).
- Run `npm run dev` → open `http://localhost:3000`.

## 2. Supabase Staging (`ap-south-1`) & Local `.env.local`
Copy `.env.example` → `.env.local` (never committed; ignored by `.gitignore`) and populate:
- `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
- Razorpay Test Mode: `NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_*`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAY_MODE=test`, `RAZORPAY_ALLOW_LIVE=false`.
- `CRON_SECRET` (random 24+ chars).
- Validate: `node scripts/check-env.mjs staging`.

## 3. Production (Vercel Dashboard Only — Never Local Disk!)
Configure Production-scoped variables strictly inside Vercel Project Settings:
- Separate Supabase Production ref (`ap-south-1`).
- Live Razorpay keys **only after written authorization**: `RAZORPAY_MODE=live`, `RAZORPAY_ALLOW_LIVE=true`.
- CA-verified GST values: `RANGOLI_SELLER_STATE_CODE`, `RANGOLI_SELLER_GSTIN`, `RANGOLI_TAX_ENABLED=true`.
- `RESEND_API_KEY`, optional `UPSTASH_REDIS_REST_URL` / `TOKEN`, and `SENTRY_DSN`.
