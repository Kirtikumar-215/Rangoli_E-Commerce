# RANGOLI — Phase 5 Configuration Guide (Staging & Test Mode)

## 1. Required Environment Variables (`.env.local` / Vercel Staging)

Copy `.env.example` to `.env.local` and configure **staging/test credentials only**:

```env
# Supabase Staging (ap-south-1)
NEXT_PUBLIC_SITE_URL=https://staging.example.com
NEXT_PUBLIC_SUPABASE_URL=https://<staging-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<staging-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<server-only-service-role-key>

# Razorpay TEST MODE ONLY (rzp_test_ prefix enforced)
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_<your_test_key_id>
RAZORPAY_KEY_SECRET=<server-only-test-secret>
RAZORPAY_WEBHOOK_SECRET=<server-only-webhook-secret>
RAZORPAY_MODE=test
RAZORPAY_ALLOW_LIVE=false

# Scheduled reservation expiry cron Bearer secret (>= 24 random chars)
CRON_SECRET=<random-24+-char-secret>

# Optional: Enable ONLY after CA confirms GSTIN, seller state & HSN rates!
RANGOLI_SELLER_STATE_CODE=
RANGOLI_SELLER_GSTIN=
RANGOLI_TAX_ENABLED=false
```

## 2. Razorpay Test Mode Dashboard Setup
1. Keep Dashboard toggle strictly in **Test Mode**.
2. Create Webhook pointing to `https://<staging-domain>/api/webhooks/razorpay` with signing secret matching `RAZORPAY_WEBHOOK_SECRET`.
3. Subscribe to events: `order.paid`, `payment.authorized`, `payment.captured`, `payment.failed`, `refund.processed`, `refund.failed`.
4. Confirm automatic capture settings with client finance team.

## 3. Scheduled Expiry Cron
Configure Vercel Cron (or equivalent scheduler) to `POST /api/cron/release-reservations` every 5 minutes with header:
```
Authorization: Bearer <CRON_SECRET>
```

## 4. Production Safety Checklist (Do NOT Activate Yet)
- Apply Phase 3 migrations to staging first and run smoke checks.
- Verify client legal name, GSTIN, state code, HSN codes, GST rates, shipping matrix, COD policy, return policy, and Grievance Officer (`Q-01`–`Q-17`).
- Obtain explicit written approval before provisioning `rzp_live_` keys or enabling `RAZORPAY_ALLOW_LIVE=true`.
