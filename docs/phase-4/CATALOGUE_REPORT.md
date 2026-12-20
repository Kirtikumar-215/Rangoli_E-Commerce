# RANGOLI — Phase 4 Catalogue Report

## Overview

Implemented the full server-rendered saree catalogue at `/shop` and curated collection pages at `/collections/[slug]` using `src/lib/commerce/catalog-adapter.ts` (`server-only`) and `src/components/products/catalogue-client.tsx`.

## Verified Capabilities

- **Search:** Matches product name, SKU (exact or substring), fabric, colour, weave, work, and occasion. Tested end-to-end with SKU `SAMPLE-BRD-003-TEL-1OF1` returning exactly 1 matching piece.
- **Filter Facets:**
  - Category (6 categories: Silk, Cotton, Designer, Bridal, Party Wear, Traditional)
  - Collection (`heirloom-edit`, `ceremonial-edit`)
  - Fabric (`Silk`, `Raw Silk`, `Tissue`, `Cotton`, `Organza`)
  - Occasion (`Wedding`, `Festive`, `Bridal`, `Evening`, `Daywear`)
  - Colour (derived dynamically from active dataset variants)
  - INR Price Range (`Under ₹15,000`, `₹15,000 – ₹25,000`, `₹25,000 & Above`)
  - Availability (`In stock only` excludes `sample-08` sold-out record)
  - 3D Ready (`has3d=true` returns `sample-01` and `sample-03`)
- **Sorting:** `featured`, `newest`, `price_asc`, `price_desc`.
- **URL State Sync:** All filters, search query, sort option, and pagination page persist in URL search parameters for shareable links and browser back/forward navigation.
- **Active Filter Chips & Clear All:** Individual chip removal and one-click `Clear All` reset.
- **Pagination:** `pageSize: 6` across 8 sample products (`Page 1 of 2` = 6 cards; `Page 2 of 2` = 2 cards) with Previous/Next controls.
- **Responsive Filter UX:** Persistent left sidebar on desktop (`lg+`) and slide-over filter drawer on mobile/tablet.
- **Explicit Preview Banner:** Clearly states Supabase credentials are unconfigured and entries/images are illustrative samples (zero fabricated live stock claims).
- **Empty & Error States:** Graceful empty-result messaging with `Clear All Filters` recovery CTA and safe error boundary fallback.
- **Header Search Overlay:** Accessible dialog (`SearchOverlay`) triggered from desktop/mobile header, dismissible via `Escape`, submitting directly to `/shop?q=...`.

## Test Evidence

- Unit tests (`tests/unit/commerce-phase4.test.ts`): SKU search, category, collection, fabric, availability, 3D flag, sorting, pagination.
- E2E tests (`tests/e2e/phase4-shopping.spec.ts`): `/shop` banner, count (`8 pieces`), sort `price_asc` (Ivory Handloom Cotton first), page 2 (`2` cards), SKU search (`1 piece`), clear-all reset, `/collections/heirloom-edit`, desktop `SearchOverlay`.
- Screenshots: `docs/phase-4/audit-screenshots/desktop-1440-shop.png`, `docs/phase-4/audit-screenshots/mobile-390-shop.png`.
