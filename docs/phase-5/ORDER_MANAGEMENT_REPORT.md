# RANGOLI — Phase 5 Order Management Report

## Schema Alignment (Zero Phase 3 Modifications)
Reuses Phase 3 tables verbatim: `orders`, `order_items`, `payments`, `refunds`, `webhook_events`, `coupons`, `coupon_redemptions`, `inventory_reservations`, `stock_movements`, `shipment_events`, `audit_logs`, `notifications`, and `invoice_sequences`.

## Lifecycle & Snapshots
- **Order Number:** Collision-resistant `RNG-YYYYMMDD-XXXXXX` (`UNIQUE`).
- **Invoice Number:** Sequential Indian financial-year format `RNG/FY26-27/00001` (`UNIQUE`) assigned on verified capture via `invoice_sequences`.
- **Immutable Item Snapshots:** Captures product name, SKU, colour, HSN code, verified GST rate (bps), unit price, and line total at order creation so later catalogue edits never alter past orders.
- **State Machine (`src/lib/orders/state-machine.ts`):** Explicit transition allowlists for `order_status`, `payment_status`, and `refund_status`.
- **Cancellation Rules (`POST /api/orders/[id]/cancel`):** Permitted strictly for `pending_payment`, `payment_failed`, `paid`, and `confirmed` (blocked for `packed`, `shipped`, `delivered`). Enforces owner or `admin`/`super_admin` access. Releases active reservations & held coupons and writes `audit_logs`.
- **Refund Foundation (`initiateOrderRefund`):** Restricted to `admin`/`super_admin`, enforces `refunded_paise + amount_paise <= amount_paise` (both app-level & DB constraint `payments_refund_cap`), supports partial and full refunds.
- **Customer Views:** `/account/orders` (RLS list), `/account/orders/[id]` (ownership-verified detail + cancel control + payment attempts + shipment timeline), `/account/orders/[id]/invoice` (printable proforma/tax invoice clearly marked `GST Pending` until seller GSTIN/tax configured).
- **Auditable Trail:** Every order creation, payment capture/mismatch, cancellation, and refund writes to immutable `audit_logs`.
