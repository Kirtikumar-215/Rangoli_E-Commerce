# RANGOLI — Phase 7 Customer Journey Report

| # | Journey | Verification Mode | Status |
| --- | --- | --- | :---: |
| 1 | Homepage → Catalogue (`/shop`) | Playwright E2E (desktop + mobile) | **PASS** |
| 2 | Search (SKU/name) & Filters / Sorting / Pagination | Playwright E2E + Unit | **PASS** |
| 3 | Collection page sorting (`/collections/heirloom-edit?sort=price_asc`) | Regression Unit + E2E | **PASS** *(fixed `F-01`)* |
| 4 | Product detail page + gallery zoom lightbox | Playwright E2E | **PASS** |
| 5 | Variant selection + 1-of-1 cap + out-of-stock blocking | Playwright E2E + Unit | **PASS** |
| 6 | Wishlist save/move-to-bag/remove | Playwright E2E + Unit | **PASS** |
| 7 | Guest cart drawer + `/cart` + reload persistence | Playwright E2E + Unit | **PASS** |
| 8 | Account registration / login / password reset | Server Actions + Zod unit *(live email deferred)* | **LOCAL PASS / CLOUD PENDING** |
| 9 | Guest → auth cart & wishlist merge | Pure helpers + auth-gated actions | **LOCAL PASS / CLOUD PENDING** |
| 10 | Checkout validation (Indian mobile/PIN/billing/terms) | Playwright E2E + Unit | **PASS** |
| 11 | Coupon validation rules | Pure evaluator unit tests *(live DB deferred)* | **LOCAL PASS / CLOUD PENDING** |
| 12 | Razorpay Test Mode order creation & HMAC verify | Fail-closed `503` + HMAC vectors | **LOCAL PASS / TEST KEYS PENDING** |
| 13 | Payment failure retry + late capture reconciliation | State machine + service logic | **LOCAL PASS / TEST KEYS PENDING** |
| 14 | Order history (`/account/orders`) | Honest unconfigured UI + RLS PGlite | **LOCAL PASS / CLOUD PENDING** |
| 15 | Order detail, cancellation & printable invoice | State machine + PGlite + SSR routes | **LOCAL PASS / CLOUD PENDING** |
| 16 | Inventory reserve, 1-of-1 lock, `SALE_ONLINE` consume | Real PostgreSQL (PGlite) | **PASS** |
| 17 | 3D viewer lazy isolation & WebGL 2D fallback | Playwright E2E + Unit | **PASS** |
| 18 | Unauthorized access & Customer A/B RLS isolation | Real PostgreSQL (PGlite) | **PASS** |
