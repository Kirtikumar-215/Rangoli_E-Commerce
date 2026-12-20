# RANGOLI — Phase 4 Wishlist Report

## Implementation Summary

- **Dedicated Route:** `src/app/wishlist/page.tsx` (Dynamic SSR loading active storefront products from `catalog-adapter.ts`).
- **Client Component:** `src/components/products/wishlist-client.tsx`.
- **Header & Mobile Menu Links:** Updated desktop heart icon and mobile drawer link from old `#wishlist` anchor directly to `/wishlist` with live badge count.

## Features Verified

- Toggle save/remove from:
  - Storefront catalogue cards (`StorefrontProductCard`)
  - Homepage cards (`ProductCard`)
  - `QuickViewModal`
  - Product Detail Page (`ProductDetailClient`)
  - Dedicated `/wishlist` page
- **Guest Persistence:** Saved `wishlistIds` persist locally in `localStorage` (`rangoli_guest_commerce_v1`).
- **Safe Cart Movement:**
  - Single-variant in-stock sarees offer **Move to Bag** (adds qty `1`, respects 1-of-1 cap, opens `CartDrawer`).
  - Multi-variant sarees offer **Select Variant** linking to `/product/[slug]`.
  - Out-of-stock sarees render disabled **Out of Stock** button.
- **Empty State:** Clear messaging and CTA back to `/shop`.
- **Authenticated Sync & Merge:** `src/app/actions/wishlist.ts` exposes RLS-protected `toggleAuthenticatedWishlistAction` and `mergeGuestWishlistAction` backed by Phase 3 `wishlists` and `wishlist_items`. Unauthenticated calls are rejected server-side.

## Test Evidence

- Unit tests (`tests/unit/commerce-phase4.test.ts`): `mergeWishlistIds` deduplication and unauthenticated Server Action rejection.
- Playwright E2E (`tests/e2e/phase4-shopping.spec.ts`): Save on PDP → `/wishlist` displays saved saree → Move to Bag opens `CartDrawer` → Remove shows empty state.
