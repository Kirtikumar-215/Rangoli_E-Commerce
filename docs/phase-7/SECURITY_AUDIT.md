# RANGOLI — Phase 7 Security Audit

## Automated & Manual Scan Results
- **`npm audit --audit-level=high`:** `0` high/critical vulnerabilities.
- **XSS Sinks:** Zero matches for `dangerouslySetInnerHTML`, `innerHTML`, or `eval(` across `src/`.
- **Secret Isolation:** `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` appear exclusively in `server-only` libraries and server API Route Handlers. Zero `.env`/`.env.local` files exist on disk.
- **Live Key Guard:** `rzp_live_*` is hard-blocked unless both `RAZORPAY_MODE=live` and `RAZORPAY_ALLOW_LIVE=true` are set.

## Security Controls Matrix
| Control | Status | Evidence |
| --- | :---: | --- |
| Auth (`getUser()` SSR, never `getSession()`) | **PASS** | `src/lib/supabase/auth.ts` |
| RLS default-deny on 32 public tables | **PASS (PGlite)** | `database-rls-inventory.test.ts` + `phase5-db-lifecycle.test.ts` |
| Customer A/B IDOR isolation (`orders`, `items`, `payments`) | **PASS (PGlite)** | `phase5-db-lifecycle.test.ts` |
| Privilege escalation prevention (`user_roles` / metadata) | **PASS (PGlite)** | `database-rls-inventory.test.ts` |
| Server-side price & coupon recomputation | **PASS** | `commerce-phase4.test.ts` + `phase5-checkout-payments.test.ts` |
| Razorpay callback & raw-body HMAC-SHA256 (`timingSafeEqual`) | **PASS** | `phase5-checkout-payments.test.ts` |
| Webhook deduplication (`webhook_events.event_id` UNIQUE) | **PASS (PGlite)** | `phase5-db-lifecycle.test.ts` |
| Order idempotency (`orders.idempotency_key` UNIQUE) | **PASS (PGlite)** | `phase5-db-lifecycle.test.ts` |
| API rate limiting (`429` + `Retry-After`) | **PASS (Local)** | `phase7-security-regression.test.ts` *(upgrade to Redis/WAF for multi-instance prod)* |
| Open-redirect protection (`auth/callback`) | **PASS** | Rejects `//`, `/\`, CR/LF |
| HTTP security headers (`nosniff`, `DENY`, `COOP`, `HSTS`, `Referrer-Policy`, `Permissions-Policy`) | **PASS (Live E2E)** | `phase7-qa-audit.spec.ts` |
| `CRON_SECRET` Bearer `timingSafeEqual` | **PASS** | `phase5-checkout-payments.test.ts` |
| Non-secret `/api/health` probe | **PASS** | `phase7-security-regression.test.ts` |
| Storage MIME/size/path validation | **PASS (Local)** | `validation-phase3.test.ts` |
| Multi-region CSRF / distributed rate limit | **PENDING PROD** | Add Vercel WAF / Upstash Redis at deployment |
