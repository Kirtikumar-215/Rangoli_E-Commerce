# RANGOLI — Database Operations Guide

## Schema Overview
All **7 ordered migrations** live under `supabase/migrations/`:
1. `20261219000100_extensions_and_types.sql` — Extensions & enums
2. `20261219000200_identity_and_roles.sql` — `profiles`, `roles`, `user_roles`, `addresses`, auth triggers
3. `20261219000300_catalog_and_stores.sql` — Categories, collections, products, variants, images, stores, public-safe views
4. `20261219000400_inventory_and_ledger.sql` — `inventory`, immutable `stock_movements`, reservations, 7 atomic RPCs
5. `20261219000500_commerce_tables.sql` — Carts, wishlists, coupons, orders, items, payments, refunds, webhooks, invoices, audit logs
6. `20261219000600_rls_policies.sql` — Default-deny RLS across all **32** public tables
7. `20261219000700_storage_buckets.sql` — 4 storage buckets (`product-images`, `collection-images`, `brand-assets`, `private-admin-assets`)

## Safe Rules
- **Never** run `supabase/seed.sql` in Production.
- **Never** `UPDATE` or `DELETE` rows in `stock_movements` or `audit_logs` (immutable triggers enforce append-only compensating entries).
- **Never** adjust `inventory.on_hand` directly — always invoke `record_stock_movement`, `transfer_stock`, `process_return_inspection`, or checkout reservation RPCs.
- Always test new migrations on **Staging** first (`npx supabase db push` with additive changes).
