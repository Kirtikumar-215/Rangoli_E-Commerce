# Known Limitations & Cloud Blockers — Phase 3

**Last Updated:** 2026-12-19

---

## 1. Local Completion vs. Cloud Integration Status

| Area | Local Code / Embedded PG Status | Live Supabase Cloud Status |
| :--- | :---: | :---: |
| 7 ordered SQL migrations (`0001`–`0007`) + `seed.sql` | ✅ Executed & verified in PGlite (real PostgreSQL WASM) | ⏳ **Pending** authorized Supabase project ref |
| RLS policies (32 tables), RBAC helpers & immutable ledgers | ✅ Verified in PGlite | ⏳ **Pending** cloud smoke test |
| Atomic inventory RPCs (1-of-1, reservations, QC returns, transfers) | ✅ Verified in PGlite | ⏳ **Pending** cloud smoke test |
| Storage buckets & RLS (`storage.objects`) | ✅ Verified in PGlite schema shim | ⏳ **Pending** live HTTP upload/signed-URL test |
| Supabase SSR clients, `proxy.ts`, Auth Actions, `/auth/callback` | ✅ Implemented, linted, typechecked & built | ⏳ **Pending** `.env.local` credentials |
| Typed Catalog & Inventory server services | ✅ Implemented & built | ⏳ **Pending** live Supabase data |

---

## 2. Explicit Missing Prerequisites (Never Fabricated)
1. **Supabase Cloud Project Authorization (`Q-15`):** No `.env.local` credentials exist, and `supabase` CLI / `docker` / `psql` are not installed locally. Confirm separate **Staging** and **Production** projects in **Mumbai (`ap-south-1`)**, owner, and billing tier (Supabase Pro recommended before production for PITR & no pausing).
2. **Real Client Business Data (`Q-01`–`Q-17`):** `supabase/seed.sql` contains strictly inactive placeholders (`is_active = false`); genuine categories, SKU pricing, HSN/GST slabs, store address, and images remain pending.
3. **Node 24 LTS Local Parity:** Local machine runs `v26.12.1` while `package.json` enforces `>=24.15.0 <25` (harmless `EBADENGINE` notice until `fnm`/`nvm-windows` is installed).
4. **Damaged Return Edge Case (Note for Phase 5):** `process_return_inspection('damaged_no_restock')` currently logs `DAMAGE_LOSS` (`-quantity`) against the main inventory row; if `on_hand` is already `0` after the original sale, Phase 5 should route damaged returns to a dedicated `QUARANTINE` store location or insert a non-sellable audit record without blocking on `on_hand >= 0`.
5. **Phase 4–6 Scope Out of Bounds:** Storefront still displays Phase 2 preview data (`src/constants/preview-catalog.ts`) — connecting live DB queries into storefront UI belongs to **Phase 4**. No Razorpay, production checkout, shipping, or full admin dashboard was built.
