# Test Report — RANGOLI (Phase 3)

**Last Updated:** 2026-12-19  
**Test Execution Honesty Notice:** Database/RLS/RPC/Storage tests executed against **real embedded PostgreSQL (`@electric-sql/pglite@0.6.3`)**, **NOT** against a live Supabase Cloud project (cloud credentials & authorization are pending).

---

## 1. Automated Verification Summary

| Suite | Tool / Engine | Result |
| :--- | :--- | :--- |
| **ESLint 10** | `npm run lint` | ✅ Exit `0` (**0 errors, 0 warnings**) |
| **TypeScript 6.0.3** | `npm run typecheck` | ✅ Exit `0` (strict + `noUncheckedIndexedAccess`) |
| **Vitest Unit + Real PG** | `npm run test` (`4` files, `17` tests) | ✅ Exit `0` (**4/4 files, 17/17 tests passed** in `5.40s`) |
| **Production Build** | `npm run build` (Next.js `16.5.3` Turbopack) | ✅ Verified cleanly (with `ƒ /account`, `ƒ /admin`, `ƒ /auth/callback`) |
| **Security Audit** | `npm audit --audit-level=high` | ✅ Verified (`0` high/critical vulnerabilities) |

---

## 2. Database, RLS, RBAC, Inventory & Storage Tests (`tests/unit/database-rls-inventory.test.ts`)
1. **Role Seed & Metadata Role Injection Defense:** Verifies all 5 approved roles (`customer`, `store_staff`, `inventory_manager`, `admin`, `super_admin`) seeded and `handle_new_user()` assigns strictly `customer` even when `raw_user_meta_data` attempts `"role":"super_admin"`.
2. **Publish Guardrail, Unique SKU & Safe View:** Verifies `PRODUCT_PUBLISH_BLOCKED` without HSN/variant/verified primary image, rejects duplicate SKUs, exposes `product_variants_public` without `cost_paise`, and denies `anon` access to base `product_variants`.
3. **One-of-One Unique Saree, Reservations, Offline Block, QC Returns, Transfers & Ledger Invariance:**
   - Rejects inwarding a 2nd unit of `is_unique_piece = true` even at a different store (`UNIQUE_PIECE_LIMIT`).
   - Allows Order A1 to reserve 1 unit (`affects_on_hand = false`), blocks Order B1 (`RESERVED_BY_ONLINE_CHECKOUT`), blocks walk-in offline sale (`RESERVED_BY_ONLINE_CHECKOUT`), and shows `out_of_stock` via `get_public_availability`.
   - Consumes reservation → `SALE_ONLINE` (`affects_on_hand = true`, `on_hand=0, reserved=0`).
   - Blocks `UPDATE` / `DELETE` on `stock_movements` (`IMMUTABLE_TABLE`).
   - Processes QC-passed return (`RETURN_ONLINE` → `on_hand=1`).
   - Executes paired `TRANSFER_OUT` + `TRANSFER_IN` on multi-stock SKU.
   - Asserts `SUM(quantity_delta) FILTER (WHERE affects_on_hand) === inventory.on_hand` across **every** inventory row.
4. **IDOR, Self-Escalation, Column Grants & Staff Scoping:**
   - Customer B sees `0` of Customer A's `addresses` and `orders`.
   - Customer A gets `0` rows from `INSERT ... SELECT` on hidden `public.roles`, AND gets rejected with `row-level security` error when attempting direct `INSERT` with exact `super_admin` UUID.
   - Customer A cannot modify `profiles.is_active` (column grant denial).
   - Customer A gets `0` rows from `audit_logs` and permission denied on `record_stock_movement` RPC.
   - Customer A cannot insert pre-approved / `verified_purchase = true` reviews.
   - `store_staff` scoped to Store A sees **only** Store A inventory (never Store B).
   - `super_admin` reads `audit_logs`.
5. **Storage Buckets & Upload Restrictions:** Verifies all 4 buckets (`product-images`, `collection-images`, `brand-assets`, `private-admin-assets`), confirms `private-admin-assets` has `public = false`, confirms customer upload denied by RLS, and admin upload succeeds.

---

## 3. Initial Failure Caught & Sharpened
During the first PGlite run, `INSERT INTO user_roles ... SELECT id FROM roles WHERE code='super_admin'` resolved with `affectedRows: 0` (blocked silently because `public.roles` RLS hid `'super_admin'` from Customer A). Updated test to assert **both** `0` rows on `INSERT ... SELECT` **and** explicit RLS violation error on direct UUID `INSERT`.

---

## 4. Not Executed Yet (Requires Live Supabase Cloud)
- Real HTTP Auth signup/email-confirmation/password-recovery/session cookie tests.
- Real Supabase Storage HTTP upload, MIME rejection, size-limit rejection, and signed URL expiry tests.
- Real multi-connection parallel TCP transaction race test (`Promise.all` across two PG connections — PGlite is single-connection WASM; single-connection serialization & row-locking SQL verified here).
