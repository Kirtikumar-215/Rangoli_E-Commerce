# RANGOLI — Phase 4 Supabase Integration Report

## Current Status

- **Live Cloud Credentials:** **NOT CONFIGURED** locally (`.env`/`.env.local` absent; `Q-15` staging/production project refs pending).
- **Cloud Integration Mode:** Dual-mode `server-only` adapter (`src/lib/commerce/catalog-adapter.ts`) automatically switches between `supabase` (when `isSupabaseConfigured()` is `true`) and explicit `preview` mode (when credentials are absent).
- **Phase 3 Integrity:** Zero files inside `supabase/migrations/` were modified; zero RLS policies were weakened.

## Reused Phase 3 Infrastructure

- `src/lib/supabase/server.ts`, `src/lib/supabase/auth.ts`
- `src/lib/env.ts` (`isSupabaseConfigured()`)
- `product_variants_public` & `store_locations_public` public-safe views (internal cost and admin inventory fields are never exposed)
- `carts`, `cart_items`, `wishlists`, `wishlist_items` RLS-bound tables (`auth.uid() = user_id`)

## Security Controls Verified

- No `SUPABASE_SERVICE_ROLE_KEY` imported or referenced in client bundles.
- All authenticated cart/wishlist Server Actions (`src/app/actions/cart.ts`, `src/app/actions/wishlist.ts`) call `getAuthenticatedContext()` and validate UUID inputs with Zod before touching Supabase.
- `POST /api/cart/revalidate` accepts only IDs + quantities (`max 50` items, integer `1–20`) and never trusts client prices, discounts, totals, or availability.

## Checks Requiring Authorized Staging Credentials (Deferred)

1. Live product/variant/image query against seeded staging `ap-south-1` project.
2. Live guest-to-authenticated cart merge immediately after Supabase email/password sign-in.
3. Live guest-to-authenticated wishlist merge immediately after sign-in.
4. Verification of `product_variants_public` + `get_public_availability` RPC under real `anon` and `authenticated` JWTs.

No fake cloud test results are claimed.
