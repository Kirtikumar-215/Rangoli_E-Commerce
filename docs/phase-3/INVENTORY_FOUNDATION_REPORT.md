# Inventory Foundation Report — RANGOLI (Phase 3)

**Last Updated:** 2026-12-19  
**Migration:** `supabase/migrations/20261219000400_inventory_and_ledger.sql`  
**Service Layer:** `src/lib/services/inventory.ts` + `src/lib/validation/inventory.ts`

---

## 1. Core Design Guarantees
- **Zero Negative Stock:** `CHECK (on_hand >= 0 AND reserved >= 0 AND on_hand >= reserved)` + generated column `available = on_hand - reserved`.
- **Immutable Audit Ledger:** Every stock event appends to `public.stock_movements` (`affects_on_hand`, `quantity_delta`, `balance_after`, `reserved_after`, `reference_type`, `reference_id`, `external_bill_ref`, `reason`, `created_by`). `UPDATE`/`DELETE` are blocked by **both** DB privileges and trigger `prevent_row_mutation()`.
- **Unique One-of-One Saree Safety (`is_unique_piece = true`):**
  - Blocks inwarding a 2nd unit at any location (`UNIQUE_PIECE_LIMIT`).
  - Caps online checkout reservation at `1` across all locations globally.
  - Blocks walk-in offline store sales when an online checkout holds the piece (`RESERVED_BY_ONLINE_CHECKOUT`).
- **Return QC Inspection Gate:** `process_return_inspection()` requires mandatory `notes`:
  - `passed_restock` → logs `RETURN_ONLINE` / `RETURN_OFFLINE` increasing `on_hand`.
  - `damaged_no_restock` → logs `DAMAGE_LOSS` **without** increasing sellable `on_hand`. *(Note: returning a damaged item that was already decremented by a prior sale should be reviewed in Phase 5 against a dedicated `damaged_quarantine` location so `on_hand` never fails negative checks if `on_hand = 0`!)*
- **Deadlock-Safe Multi-Location Transfers:** `transfer_stock()` locks both `(variant_id, store_location_id)` rows in deterministic UUID order (`FOR UPDATE`) and writes paired `TRANSFER_OUT` + `TRANSFER_IN` inside one atomic transaction.
- **Public Availability Masking:** `get_public_availability(variant_id)` returns bucketed labels (`in_stock` / `low_stock` / `out_of_stock` and `available_in_store` / `unavailable`) so exact internal inventory counts are never leaked publicly.

---

## 2. Exact Ledger Reconciliation Invariant
```sql
SELECT i.variant_id, i.store_location_id, i.on_hand,
       COALESCE(SUM(m.quantity_delta) FILTER (WHERE m.affects_on_hand), 0) AS ledger_sum
FROM public.inventory i
LEFT JOIN public.stock_movements m
  ON m.variant_id = i.variant_id AND m.store_location_id = i.store_location_id
GROUP BY i.variant_id, i.store_location_id, i.on_hand;
```
Verified **exact equality** across all rows inside the Phase 3 embedded PostgreSQL test suite.
