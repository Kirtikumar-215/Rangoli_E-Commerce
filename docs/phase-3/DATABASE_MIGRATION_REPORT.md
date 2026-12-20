# Database Migration Report — RANGOLI (Phase 3)

**Last Updated:** 2026-12-19  
**Engine Target:** Supabase PostgreSQL (PostgreSQL 15+/16+)  
**Verification Engine:** Embedded real PostgreSQL (`@electric-sql/pglite@0.6.3`) — **NOT** yet applied to a remote Supabase Cloud project (no cloud credentials/authorization provided yet).

---

## 1. Ordered Reproducible Migrations (`supabase/migrations/`)

| Order | File | Purpose |
| :---: | :--- | :--- |
| 1 | `20261219000100_extensions_and_types.sql` | `pgcrypto`, `pg_trgm`, 14 PostgreSQL ENUM types, `set_updated_at()` helper |
| 2 | `20261219000200_identity_and_roles.sql` | `profiles`, `roles` (5 seeded roles), `user_roles`, `addresses`, `handle_new_user()` trigger, 6 `SECURITY DEFINER` RBAC helpers (`SET search_path = public, pg_temp`) |
| 3 | `20261219000300_catalog_and_stores.sql` | `store_locations`, `categories`, `collections`, `products` (+ `search_vector` GIN + trigram + publish guardrail trigger), `product_collections`, `product_variants` (unique SKU + integer `paise`), `product_images` (single primary partial unique index), `store_appointments`, `newsletter_subscribers`, public views (`product_variants_public`, `store_locations_public`) |
| 4 | `20261219000400_inventory_and_ledger.sql` | `inventory` (generated `available = on_hand - reserved`, non-negative CHECK), immutable `stock_movements` (`affects_on_hand`), `inventory_reservations`, immutability trigger, and 7 atomic RPCs |
| 5 | `20261219000500_commerce_tables.sql` | `carts`, `cart_items`, `wishlists`, `wishlist_items`, `coupons`, `coupon_redemptions`, `orders` (tax split CHECK, INR currency CHECK), `order_items`, `payments` (refund cap CHECK), `refunds`, `webhook_events`, `shipment_events`, `reviews`, immutable `audit_logs`, `notifications`, `invoice_sequences` |
| 6 | `20261219000600_rls_policies.sql` | RLS enabled on **32/32 public tables**, scalar `(SELECT auth.uid())` policy pattern, column-level update restriction on `profiles`, public view grants |
| 7 | `20261219000700_storage_buckets.sql` | 4 Supabase Storage buckets (`product-images`, `collection-images`, `brand-assets`, `private-admin-assets`) with MIME allow-lists, size caps, and `storage.objects` RLS |

Supporting files: `supabase/config.toml` (unlinked local config `rangoli-local`), `supabase/seed.sql` (non-production inactive placeholders only; zero fabricated client facts).

---

## 2. Documented Deviations from Phase 1 `DATABASE_DESIGN.md`

| ID | Deviation | Reason | Impact |
| :--- | :--- | :--- | :--- |
| **DEV-001** | Renamed `public.users` → **`public.profiles`** (1:1 FK to `auth.users(id)`) | Avoids name collision & ambiguity with Supabase's internal `auth.users` table and matches Phase 3 prompt | Low — clean 1:1 profile pattern |
| **DEV-002** | Seeded roles set to **`customer`, `store_staff`, `inventory_manager`, `admin`, `super_admin`** (instead of Phase 1 draft labels `support_agent`, `catalog_manager`, `store_manager`) | Explicitly aligned with Phase 3 authorization specification | Low — `store_staff` supports optional `store_location_id` scoping |
| **DEV-003** | Added **`reserved_after`** column to `stock_movements` | Improves audit completeness so both `balance_after` (`on_hand`) and `reserved_after` are snapshotted on every movement row | Additive improvement |
| **DEV-004** | Renamed storage bucket slugs to Phase 3 specification: `product-images`, `collection-images`, `brand-assets`, `private-admin-assets` (Phase 6 3D bucket `catalog-3d` deferred until Phase 6) | Strictly aligns with Phase 3 Storage task without premature unused buckets | Low — Phase 6 adds `catalog-3d` migration |
| **DEV-005** | Deferred `coupon_redemptions` / `checkout` / `webhook` transactional RPCs to Phase 5 | Strict Phase 3 scope boundary (no Razorpay/production checkout yet) | Tables exist & RLS-protected now |

---

## 3. Applying to Supabase Cloud (Once Client Authorizes Project — `Q-15`)
```bash
# Link ONLY after client confirms Staging vs. Production project ID (ap-south-1 Mumbai)
npx supabase login
npx supabase link --project-ref <AUTHORIZED_PROJECT_REF>
npx supabase db push
```
Never run `seed.sql` against Production!
