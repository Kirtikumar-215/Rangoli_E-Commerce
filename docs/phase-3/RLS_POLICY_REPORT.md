# RLS Policy & Authorization Report — RANGOLI (Phase 3)

**Last Updated:** 2026-12-19  
**Migration:** `supabase/migrations/20261219000600_rls_policies.sql`

---

## 1. Coverage & Core Hardening Guarantees
- **RLS Enabled:** **32 / 32** exposed `public` tables (`default-deny` when no policy matches).
- **Performance Pattern:** Every policy wraps `auth.uid()` and RBAC helper calls inside scalar subqueries (`(SELECT auth.uid())`, `(SELECT public.is_admin())`) so PostgreSQL evaluates them **once per query**, not per row.
- **`SECURITY DEFINER` Hardening:** Every privileged function pins `SET search_path = public, pg_temp;`, executes `REVOKE EXECUTE ... FROM PUBLIC;`, and grants execution strictly to the minimal required role (`service_role` for mutating inventory RPCs; `authenticated` for RBAC check helpers; `anon, authenticated` for `get_public_availability`).
- **Privilege Escalation Prevention:**
  - `handle_new_user()` ignores `raw_user_meta_data.role` and inserts strictly `'customer'`.
  - `user_roles` mutations restricted exclusively to `super_admin`.
  - `profiles` column grants restrict self-updates strictly to `(full_name, phone, privacy_consent_at, consent_version)` — users cannot alter `email`, `is_active`, or `deleted_at`.
  - `product_variants` base table (containing `cost_paise`) is revoked from `anon` and restricted via RLS to inventory staff; storefront reads **`product_variants_public`** view.
  - `stock_movements` and `audit_logs` enforce both `REVOKE UPDATE, DELETE` **and** `BEFORE UPDATE OR DELETE` immutability triggers.
  - `reviews` `INSERT` policy enforces `status = 'pending' AND verified_purchase = false` so buyers cannot forge verified/approved reviews.

---

## 2. Role Access Matrix

| Table Group | `anon` | `customer` | `store_staff` | `inventory_manager` | `admin` | `super_admin` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `categories`, `collections`, `products` (active), `product_images` | Read | Read | Read | Read | CRUD | CRUD |
| `product_variants_public`, `store_locations_public` (views) | Read | Read | Read | Read | Read | Read |
| `product_variants` (incl. `cost_paise`) | **DENY** | **DENY** | Read | Read | CRUD | CRUD |
| `profiles`, `addresses`, `carts`, `wishlists` (+ items) | **DENY** | Own only | Own only | Own only | Own (+ profile read) | Own (+ profile read) |
| `orders`, `order_items`, `payments`, `shipment_events` | **DENY** | Read own | Read own | Read own | Read all | Read all |
| `inventory`, `stock_movements` | **DENY** | **DENY** | Read assigned store | Read all | Read all | Read all |
| `inventory` mutation RPCs | **DENY** | **DENY** | Via Server RBAC → `service_role` | Via Server RBAC → `service_role` | Via Server RBAC → `service_role` | Via Server RBAC → `service_role` |
| `user_roles`, `audit_logs`, `webhook_events`, `invoice_sequences` | **DENY** | Read own role only | Read own role only | Read own role only | `roles` read | Full governance |
