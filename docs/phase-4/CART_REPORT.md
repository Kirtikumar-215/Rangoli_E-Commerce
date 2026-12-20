# RANGOLI — Phase 4 Shopping Cart Report

## Architecture & Security Model

- **Client Persistence (Zero Trusted Pricing):** `src/lib/store.ts` persists ONLY `{ productId, productSlug, variantId, quantity }` (plus `wishlistIds`) under `localStorage` key `rangoli_guest_commerce_v1`. Prices, discounts, availability, and totals are **never** stored in or trusted from the browser.
- **Authoritative Server Revalidation:** `CartRevalidator` (`src/components/cart/commerce-provider.tsx`) sends cart references to `POST /api/cart/revalidate` (`Cache-Control: no-store`). The handler validates input strictly with Zod and recomputes INR prices, MRP savings, 1-of-1 caps, out-of-stock blocks, and subtotals from `catalog-adapter.ts`.
- **Authenticated Persistence & Merge:** `src/app/actions/cart.ts` provides RLS-bound Server Actions (`upsertAuthenticatedCartItemAction`, `removeAuthenticatedCartItemAction`, `mergeGuestCartAction`) backed by Phase 3 `carts`, `cart_items`, and `product_variants_public`. Unauthenticated calls are rejected server-side.
- **Guest → Auth Merge Helper:** `mergeCartLines()` (`src/lib/commerce/merge.ts`) merges matching `variantId` lines without duplicates while respecting per-variant caps (`1` for one-of-one sarees).

## UI Experiences

- **Slide-Over `CartDrawer`** (`src/components/cart/cart-drawer.tsx`): Accessible dialog (`Escape` dismiss), preview mode banner, line items with server-revalidated prices, qty steppers clamped by 1-of-1/cap, remove action, adjustment/unavailable alerts, savings & subtotal, `View Full Shopping Bag` primary CTA, and calm `secondary` `Checkout Scope Preview (Phase 5)` link.
- **Full `/cart` Page** (`src/app/cart/page.tsx` + `src/components/cart/cart-page-client.tsx`): Persistent order summary card, clear-bag control, empty state with CTAs to `/shop` and `/wishlist`, honest Phase 5 notice (zero fake order placement or payments).

## Test Evidence

- Unit tests (`tests/unit/commerce-phase4.test.ts`): 1-of-1 cap = 1, OOS blocked = 0, authoritative paise totals/savings, merge deduplication, Zod 400 rejection on invalid payload, client price-tampering ignored (`pricePaise: 100` overridden to authoritative `2450000` paise), unauthenticated Server Action rejection, Zustand store cap enforcement.
- Playwright E2E (`tests/e2e/phase4-shopping.spec.ts`): Add to Bag → Drawer opens (`₹24,500`) → increment qty (`₹49,000`) → navigate to `/cart` → full reload persistence (`₹49,000`) → remove → empty state.
- Screenshots: `desktop-1440-cart-drawer.png`, `desktop-1440-cart.png`, `mobile-390-cart-drawer.png`, `mobile-390-cart.png`.
