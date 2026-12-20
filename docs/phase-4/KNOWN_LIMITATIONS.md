# RANGOLI — Phase 4 Known Limitations & Open Dependencies

## 1. Local Preview Mode vs. Live Backend
- Supabase staging/production credentials (`Q-15`) are not configured locally. Storefront routes operate cleanly in explicit **Preview Mode** using 8 illustrative sample products in `src/constants/preview-catalog.ts`.
- Guest cart & wishlist persist in `localStorage` (IDs + quantities only). Post-login DB merge Server Actions (`mergeGuestCartAction`, `mergeGuestWishlistAction`) are implemented and unit-tested for auth gating, awaiting live Supabase sign-in testing.

## 2. Strictly Excluded Scope (Phases 5–6)
- **No Razorpay payments** or live order creation (`/checkout` remains an honest Phase 5 scope page).
- **No live GST/shipping/pincode serviceability/COD engine** (delivery notice on PDP is explicitly labelled placeholder).
- **No admin dashboard CRUD or POS sync**.
- **No custom Blender `.glb` saree models** (`Progressive3DViewer` falls back gracefully and never fakes saree geometry).

## 3. Temporary Media & Unresolved Client Inputs (`Q-01`–`Q-17`)
- Product/editorial images in `public/images/` are temporary generated previews (13 unique images; `cat-traditional` and `three-d-teaser` share existing preview assets pending client shoot).
- Legal entity name, GSTIN, verified HSN codes, Grievance Officer, physical store address/hours/phone, social handles, real SKUs/prices, and return/shipping policies remain unfabricated placeholders pending client input.
- Because the workspace is not initialized as a Git repository, no Git commits were created automatically.

## 4. Phase 4 Bug Fixes Logged Before Completion
- Fixed ESLint `react-hooks/set-state-in-effect` in `catalogue-client.tsx` by using render-time `prevQ` state sync.
- Fixed `react-hooks/exhaustive-deps` warning in `product-gallery.tsx` with `React.useMemo`.
- Fixed TypeScript return-shape mismatches in `product/[slug]/page.tsx`, `wishlist/page.tsx`, and `commerce-phase4.test.ts`, plus `@/lib/money` import paths in `cart-drawer.tsx` and `cart-page-client.tsx`.
- Fixed mobile collapsed-height bug on `Progressive3DViewer` (`h-[280px] sm:h-auto sm:aspect-[4/3]`).
