# RANGOLI — Phase 5 Security Audit

| Control | Implementation | Verification |
| --- | --- | --- |
| Zero client price/total trust | `/api/checkout/preview` & `/api/checkout/create-order` recompute strictly from server DB / preview catalogue | Unit test injects `pricePaise: 100` → overridden to `2450000` |
| Constant-time HMAC verification | `crypto.timingSafeEqual` on both Razorpay callback & raw-body webhook signatures | Unit tests reject tampered IDs, signatures, and altered whitespace |
| Live-key safety guard | `rzp_live_*` blocked unless `RAZORPAY_MODE=live` AND `RAZORPAY_ALLOW_LIVE=true` | Unit test verifies `mode: 'blocked'` |
| Secret isolation | `razorpay.ts` & `order-service.ts` marked `import 'server-only'`; zero secret keys logged or exposed | `next build` passes with strict client/server boundaries |
| Raw-body webhook dedupe | `await request.text()` + `webhook_events.event_id` UNIQUE | Unit + PGlite UNIQUE constraint test |
| Duplicate order protection | `orders.idempotency_key` UNIQUE + existing order reuse | PGlite UNIQUE constraint test |
| IDOR & ownership protection | `getCustomerOrderById` & `cancelCustomerOrder` verify `user_id = auth.uid()` or admin; PostgreSQL RLS independently isolates `orders`, `order_items`, `payments` | PGlite test confirms Customer B sees `0` rows of Customer A's order, items, and payments |
| Tax split & refund cap invariants | DB `CHECK` constraints `orders_tax_split_valid` & `payments_refund_cap` + app validators | Unit + PGlite constraint tests |
| Cron endpoint protection | `POST /api/cron/release-reservations` requires `CRON_SECRET` (>= 24 chars) via `timingSafeEqual` | Unit test confirms `401` on bad token |
| Error sanitization | Routes map `OrderServiceError` safely and never leak raw Postgres/Razorpay internals | Code review + fail-closed route tests |
| PII hygiene | `sanitizeProviderMeta()` strips email, phone, card, and UPI VPA before persisting metadata JSON | Unit test confirms stripped keys |
| Phase 3 policy preservation | Zero edits to `supabase/migrations/` | Verified intact |
