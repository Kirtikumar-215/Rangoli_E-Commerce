# RANGOLI — Phase 5 Payment Integration Report (Razorpay)

## Adapter Architecture (`src/lib/integrations/razorpay.ts`)
- Built with native `fetch` + Zod response validation + Node `crypto` (zero unnecessary third-party SDK bloat, fully `server-only`).
- **Default Safety Mode:** `RAZORPAY_MODE=test` and `RAZORPAY_ALLOW_LIVE=false`. Keys beginning with `rzp_live_` are **hard-blocked** unless explicitly overridden with both env flags.
- **Secret Isolation:** `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` are never prefixed with `NEXT_PUBLIC_`, never imported into Client Components, and never logged.
- **PII Stripping:** `sanitizeProviderMeta()` whitelists only safe gateway fields (`id`, `amount`, `currency`, `status`, `order_id`, `method`, error codes) and strips emails, phone numbers, card/UPI VPAs before writing `payments.raw_meta_sanitized`.

## Verification & Idempotency Flow
1. **Server Order Creation (`POST /api/checkout/create-order`):** Computes payable INR paise strictly server-side, reserves inventory atomically, creates Razorpay order via REST API (`POST /v1/orders`), inserts `payments` (`status: 'created'`). Fails closed with `503 CONFIG_REQUIRED` when credentials are absent.
2. **Callback Verification (`POST /api/payments/verify`):** Verifies `HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)` via `crypto.timingSafeEqual`. Checks exact DB `amount_paise` and `currency === 'INR'`. Never trusts frontend callback success alone.
3. **Raw-Body Webhook (`POST /api/webhooks/razorpay`):** Reads raw payload via `await request.text()`, verifies `x-razorpay-signature` via `crypto.timingSafeEqual`, deduplicates `x-razorpay-event-id` against `webhook_events.event_id` (`UNIQUE`), and handles:
   - `order.paid` / `payment.captured` → idempotent `finalizeVerifiedPayment()`
   - `payment.failed` → records attempt failure **without** releasing active reservation until `expires_at`
   - `refund.processed` / `refund.failed` → updates `refunds` row status
4. **Reconciliation-Safe Transitions:** Once `captured`, a payment NEVER regresses to `created` or `failed`. Late UPI captures arriving after a `failed` attempt are accepted safely.

## Blocker Notice
No authorized Razorpay Test Mode credentials (`rzp_test_*`) are configured locally. **No real Razorpay API calls or live test-card payments were executed.** All automated verification used local HMAC vectors and fail-closed route tests.
