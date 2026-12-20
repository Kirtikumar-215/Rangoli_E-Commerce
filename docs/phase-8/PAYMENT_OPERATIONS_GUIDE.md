# RANGOLI — Payment Operations Guide (Razorpay)

- **Default Safe Mode:** `RAZORPAY_MODE=test`, `RAZORPAY_ALLOW_LIVE=false`.
- **Order Verification:** Payments are **never** marked paid from browser callbacks alone — every transition requires constant-time HMAC-SHA256 verification via `/api/payments/verify` or raw-body webhook `/api/webhooks/razorpay`.
- **Webhook Events Subscribed:** `order.paid`, `payment.authorized`, `payment.captured`, `payment.failed`, `refund.processed`, `refund.failed`.
- **Delayed UPI Captures:** Failed attempts keep the 15-min stock hold open for retry; expiry cron (`/api/cron/release-reservations`) checks Razorpay **before** releasing any hold so late captures reconcile cleanly.
- **Refunds:** Only `admin` / `super_admin` may initiate refunds (`initiateOrderRefund`). Both app logic and PostgreSQL `payments_refund_cap` enforce `refunded_paise <= amount_paise`.
- **Daily Reconciliation:** Export `payments` + `refunds` from Supabase and reconcile against Razorpay Dashboard Settlements by `provider_payment_id`, `amount_paise`, and `refunded_paise`.
- **Emergency Kill Switch:** Set `RAZORPAY_ALLOW_LIVE=false` in Vercel Production env and redeploy to halt new live charges immediately while preserving webhook reconciliation.
