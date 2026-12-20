# RANGOLI — Phase 4 Product Detail Page Report

## Route

- `src/app/(store)/product/[slug]/page.tsx` (Dynamic SSR with Open Graph metadata)
- Client components: `src/components/products/product-detail-client.tsx`, `src/components/products/product-gallery.tsx`

## Verified Features

- **Multi-Angle Gallery & Lightbox Zoom:** Thumbnail strip, primary `3:4` portrait image, previous/next buttons, shot-type label (`Full Drape`, `Pallu`, `Weave Macro`, `Detail`), and accessible modal lightbox with `ArrowLeft`, `ArrowRight`, and `Escape` keyboard support.
- **Variant Selector:** Swatch + label buttons switch SKU, colour, finish label, INR price, discount visibility, availability badge, and matching gallery image (tested on `sample-burgundy-zari-silk` switching between standard `Deep Burgundy` and 1-of-1 `Royal Maroon`).
- **Honest Discount Display:** Strike-through MRP and `% off` render strictly when `mrpPaise > pricePaise`.
- **One-of-One Saree Enforcement:** When `isUniquePiece === true` (e.g. `var-01-maroon`, `var-03-teal`), displays `One-of-a-Kind · Max Qty 1` badge, caps quantity at `1`, and disables the increment button. Enforced again server-side in `/api/cart/revalidate` and `src/app/actions/cart.ts`.
- **Out-of-Stock Handling:** On `sample-crimson-bridal-archive` (`availability === 'out_of_stock'`), renders explicit unavailability message and disables `Out of Stock` purchase buttons on both desktop and sticky mobile bar.
- **Textile & Operational Metadata Accordions:** SKU, Fabric, Weave, Work/Craft, Occasion, Origin (placeholder), Length, Blouse Piece notes, HSN Code (flagged pending CA verification), Care & Storage, and Physical Store Viewing link.
- **Delivery Placeholder:** Clearly labelled placeholder pending client courier, dispatch, COD, and return policy approval (`Q-08`–`Q-10`).
- **Sticky Mobile Purchase Bar:** Fixed bottom purchase bar on `< lg` viewports displaying variant summary, INR price, and primary `Add to Bag` / `Out of Stock` action.
- **Related Sarees:** Prioritises same-category sarees from the active catalogue adapter (4 cards).
- **Breadcrumbs:** Home → Shop → Category → Product.

## Test Evidence

- Playwright E2E (`tests/e2e/phase4-shopping.spec.ts`): multi-variant switch, SKU update, 1-of-1 disabled increment, lightbox open/Escape close, pure 1-of-1 saree cap, out-of-stock disabled button.
- Screenshots: `docs/phase-4/audit-screenshots/desktop-1440-pdp.png`, `docs/phase-4/audit-screenshots/mobile-390-pdp.png`.
