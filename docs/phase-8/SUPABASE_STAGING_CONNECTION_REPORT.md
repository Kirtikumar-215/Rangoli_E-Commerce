# RANGOLI — Supabase Staging Connection & Migration Execution Report

**Workspace:** `D:\Downloads\RANGOLI`  
**Date:** 2026-12-20  
**Target Environment:** **STAGING ONLY**  
- **Project Name:** `rangoli-staging`
- **Project Ref:** `dtrayquoejqjnnnyytkb`
- **Verified Region:** `eu-west-2` (**West Europe — London**)
- **Project Status:** `ACTIVE_HEALTHY`
- **PostgreSQL Engine:** `17` (`17.12.0.010`, GA)
- **Other Projects in Account:** **None** (`linked: true`; zero production project exists or is linked)

**Status:** **ALL 7 MIGRATIONS APPLIED & VERIFIED LIVE (`DB_PUSH_EXIT=0`)**  
**Zero fabricated business data inserted, zero production resources modified, zero Vercel deployments run, zero Razorpay Live Mode activated, and zero secrets printed or committed.**

---

## 1. Applied Migrations (`7/7` — `local === remote`)

Executed: `npx --yes supabase db push --remote --yes` → **`DB_PUSH_EXIT=0`**  
Verified post-push: `npx --yes supabase migration list --remote` → **`local === remote` for all 7/7 migrations**:

| Order | Migration Version | File | Remote Status |
| :---: | :---: | --- | :---: |
| 1 | `20261219000100` | `20261219000100_extensions_and_types.sql` | **APPLIED & SYNCED** |
| 2 | `20261219000200` | `20261219000200_identity_and_roles.sql` | **APPLIED & SYNCED** |
| 3 | `20261219000300` | `20261219000300_catalog_and_stores.sql` | **APPLIED & SYNCED** |
| 4 | `20261219000400` | `20261219000400_inventory_and_ledger.sql` | **APPLIED & SYNCED** |
| 5 | `20261219000500` | `20261219000500_commerce_tables.sql` | **APPLIED & SYNCED** |
| 6 | `20261219000600` | `20261219000600_rls_policies.sql` | **APPLIED & SYNCED** |
| 7 | `20261219000700` | `20261219000700_storage_buckets.sql` | **APPLIED & SYNCED** |

- **Seeds applied:** `[]` (ZERO fabricated business data!)
- **Roles SQL applied:** `[]`

---

## 2. Live Database Verification (`--read-only`)

- **Public Tables Created:** **`32 / 32`**
- **RLS Enabled (`pg_tables.rowsecurity = true`):** **`32 / 32`** (100% coverage)
  - `addresses`, `audit_logs`, `cart_items`, `carts`, `categories`, `collections`, `coupon_redemptions`, `coupons`, `inventory`, `inventory_reservations`, `invoice_sequences`, `newsletter_subscribers`, `notifications`, `order_items`, `orders`, `payments`, `product_collections`, `product_images`, `product_variants`, `products`, `profiles`, `refunds`, `reviews`, `roles`, `shipment_events`, `stock_movements`, `store_appointments`, `store_locations`, `user_roles`, `webhook_events`, `wishlist_items`, `wishlists`
- **Public RLS Policies (`pg_policies` where `schemaname = 'public'`):** **`44`**
- **Safe Public Views (`information_schema.views`):** **`2`**
  - `product_variants_public`
  - `store_locations_public`
- **Seeded RBAC Roles (`public.roles`):** **`5 / 5`**
  - `admin` (`Administrator`), `customer` (`Customer`), `inventory_manager` (`Inventory Manager`), `store_staff` (`Store Staff`), `super_admin` (`Super Administrator`)

---

## 3. Live Storage Bucket Verification (`--read-only`)

- **Buckets Created (`storage.buckets`):** **`4 / 4`**
- **Storage RLS Policies (`storage.objects`):** **`4`**

| Bucket | Public | Size Limit | Allowed MIME Types |
| --- | :---: | :---: | --- |
| `brand-assets` | `true` | `5 MB` (`5,242,880 B`) | `image/jpeg`, `image/png`, `image/webp`, `image/avif`, `image/svg+xml` |
| `collection-images` | `true` | `10 MB` (`10,485,760 B`) | `image/jpeg`, `image/png`, `image/webp`, `image/avif` |
| `product-images` | `true` | `10 MB` (`10,485,760 B`) | `image/jpeg`, `image/png`, `image/webp`, `image/avif` |
| `private-admin-assets` | **`false`** | `25 MB` (`26,214,400 B`) | `application/pdf`, `text/csv`, `application/json` |

---

## 4. Warnings & Notes

1. **Transient Post-Push Network Blip:** Immediately after `db push` returned `DB_PUSH_EXIT=0`, the chained `migration list --remote` hit a transient `DbConfigLoginRoleNetworkError: TransportError`. Re-running `migration list --remote` immediately afterward succeeded cleanly (`7/7` `local === remote`).
2. **CLI Branch Label (`environment: "production"`):** Supabase CLI `3.7.0` labels any project's primary database branch `"production"` in output metadata. Confirmed conclusively that the target project is **`rangoli-staging` (`dtrayquoejqjnnnyytkb`, `eu-west-2`)**.
3. **Local Config Alignment:** `supabase/config.toml` was previously updated from `major_version = 16` → `17` to match live `rangoli-staging` PostgreSQL `17.12.0.010` and CLI `3.7.0`.
4. **Region Pairing Note:** `rangoli-staging` is in **`eu-west-2` (London)** while `vercel.json` specifies `bom1` (Mumbai). Acceptable for functional staging; align region with future Mumbai Production (`ap-south-1`).

---

## 5. Next Steps (Stopped Cleanly — Awaiting Approval)

1. Commit local updates (`M .gitignore`, `M supabase/config.toml`, `?? docs/phase-8/SUPABASE_STAGING_CONNECTION_REPORT.md`) when ready.
2. Configure **Vercel Hobby** Staging env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `RAZORPAY_MODE=test`, `RAZORPAY_ALLOW_LIVE=false`).
3. Configure Supabase Staging Auth **Site URL** + **Redirect URLs** (`https://<staging-url>/auth/callback`) after Vercel URL is assigned.
4. Set up external `cron-job.org` 5-minute `GET` scheduler per `docs/phase-8/VERCEL_HOBBY_SCHEDULER_GUIDE.md`.
