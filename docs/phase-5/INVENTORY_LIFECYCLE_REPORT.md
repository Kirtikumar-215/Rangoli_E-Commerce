# RANGOLI — Phase 5 Inventory Lifecycle Report

## Integration With Phase 3 Atomic RPCs
All stock mutations route exclusively through Phase 3 `SECURITY DEFINER` RPCs (service-role only, `FOR UPDATE` row locking, zero direct `inventory` or `stock_movements` mutations):

1. **Checkout Hold (`reserve_inventory_for_order`):** Reserves quantity for `15` minutes (`affects_on_hand = false`). If reserving item `N` fails, all preceding holds `1..N-1` are rolled back via `release_inventory_reservation` and the order is marked `cancelled`.
2. **Verified Capture (`consume_inventory_reservation`):** Atomically decrements `on_hand` and `reserved`, marks reservation `consumed`, and appends immutable `SALE_ONLINE` ledger movement.
3. **Payment Failure Inside TTL:** Keeps reservation `active` until `expires_at` so customers can retry UPI/Card without losing a one-of-one saree.
4. **Cancellation (`release_inventory_reservation(..., 'released')`):** Immediately frees `reserved` stock and appends compensating `RELEASE` ledger entry.
5. **Cron Expiry (`POST /api/cron/release-reservations`):** Protected by `CRON_SECRET` Bearer (`timingSafeEqual`). Queries Razorpay `fetchRazorpayOrderPayments()` **before** expiring any hold — if a slow UPI capture succeeded at minute 14, reconciles the order as `paid` instead of releasing stock!

## Real PostgreSQL (PGlite) Concurrency Proof
`tests/unit/phase5-db-lifecycle.test.ts` verified on all 7 Phase 3 migrations:
- Second reservation attempt on a one-of-one saree fails cleanly with `RESERVED_BY_ONLINE_CHECKOUT` / `INSUFFICIENT_STOCK`.
- Consuming the winning reservation moves `inventory` from `{ on_hand: 1, reserved: 1, available: 0 }` to `{ on_hand: 0, reserved: 0, available: 0 }`.
