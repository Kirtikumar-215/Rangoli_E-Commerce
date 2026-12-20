# RANGOLI — Phase 7 Payment & Order Reliability Report

- **Server-Side Pricing:** Client-tampered `pricePaise` / `totalPaise` fields are ignored in `/api/cart/revalidate`, `/api/checkout/preview`, and `/api/checkout/create-order`.
- **Reconciliation-Safe Transitions:** `captured` payments never regress to `created`/`failed`; late UPI captures after a `failed` attempt are safely accepted.
- **Duplicate Webhook Protection:** `webhook_events.event_id` (`UNIQUE`) rejects duplicates cleanly at both app and PostgreSQL layers.
- **Duplicate Order Protection:** `orders.idempotency_key` (`UNIQUE`) prevents double order creation on network retries/double-clicks.
- **Reservation Lifecycle:** 15-minute TTL holds created atomically via `reserve_inventory_for_order`; partial multi-item failures roll back earlier holds. Expiry cron (`CRON_SECRET`) queries Razorpay before releasing holds so slow UPI captures are reconciled instead of falsely released.
- **Refund Safety:** `payments_refund_cap` DB constraint + `validateRefundRequest()` block over-refunds and failed-payment refunds.
- **Tax & Shipping Honesty:** `orders_tax_split_valid` guarantees `tax_paise = cgst_paise + sgst_paise + igst_paise`; shipping, GST, and COD stay explicitly `pending_client_config` (`₹0`, `codAvailable: false`) until client approves verified rates.
- **Invoice Numbering:** Collision-free FY sequence (`RNG/FY26-27/00001`).
- **Live Mode Status:** Strictly disabled (`RAZORPAY_ALLOW_LIVE=false`).
