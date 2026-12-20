# Test Strategy — RANGOLI

**Phase:** 1 of 8  
**Last Updated:** 2026-12-19  
**Tooling (Verified):** `vitest@5.1.2` + `jsdom@31.3.0` + `@playwright/test@1.66.1` + Supabase local CLI / test project + Razorpay Test Mode

---

## 1. Testing Pyramid & Quality Gates

| Layer | Tooling | Target Coverage / Focus | Runs When |
| :--- | :--- | :--- | :--- |
| **Unit Tests** | Vitest | Money/INR `paise` math, GST CGST/SGST/IGST splits, coupon rules, Zod schemas, Indian PIN/phone validation, state-machine guards, HMAC signature helpers | Every PR & pre-commit fast check |
| **Integration Tests** | Vitest + Test PostgreSQL (Supabase local) | Atomic RPCs (`create_order_with_reservation`, `finalize_verified_payment`, offline sale ledger, transfers), RLS policies (positive + negative!), race-condition concurrency on unique `quantity = 1` sarees | Every PR affecting `src/features/`, `api/`, or `supabase/` |
| **E2E Browser Tests** | Playwright (Chromium, WebKit, Mobile viewport) | Full browse → search/filter → PDP → 3D lazy load → wishlist → cart → checkout → mocked/test-mode payment → order history → Admin stock/order ops | CI on PRs to `main` & pre-release |
| **No-WebGL Fallback E2E** | Playwright (WebGL disabled flags) | Proves complete storefront, PDP gallery, cart, and checkout work with **zero console errors** and no WebGL support | Every release / 3D change |
| **Security & RLS Audits** | Automated Vitest RLS suite + OWASP checklist + dependency/secret scans | Verify `anon` and cross-user `authenticated` requests cannot read PII, orders, cost prices, audit logs, or invoke admin RPCs; verify webhook HMAC rejection & replay dedupe | Phase 5 & Phase 7 gate |
| **Accessibility (a11y)** | `@axe-core/playwright` + manual keyboard/screen-reader sweep | Zero critical/serious WCAG 2.1 AA violations on Homepage, Catalogue, PDP, Cart, Checkout, Store, Policies | Phase 7 & ongoing |
| **Performance & Budgets** | Lighthouse CI + bundle analyzer + GLB validator | Core Web Vitals targets ([NFR](../project/NON_FUNCTIONAL_REQUIREMENTS.md)), non-3D JS bundle ≤ 220 KB gz, GLB desktop ≤ 8 MB / mobile ≤ 3.5 MB | Phase 6/7 & release gate |

---

## 2. Critical Test Scenarios by Domain

### 2.1 Unit Testing (Pure Business Logic)
- **INR Formatting & Rounding:** `12450000 paise` → `₹1,24,500.00` (`en-IN` lakh/crore grouping); zero float rounding drift across discounts + GST + quantities.
- **GST Split Engine:** Intra-state orders split tax into equal `CGST + SGST`; inter-state orders assign `IGST` (tested for both tax-inclusive and tax-exclusive modes pending `Q-05`).
- **Coupon Validator:** Expired, inactive, below `min_order_paise`, percent with `max_discount_paise` cap, flat `paise` greater than subtotal (clamped cleanly), per-user & total usage caps.
- **Order State Machine:** Legal transitions pass; illegal transitions (e.g., `refunded → paid`, `shipped → pending_payment`, `payment_failed → delivered`) throw explicit domain errors.

### 2.2 Integration & Database / RLS Testing
- **RLS Negative Tests (Zero Leak Guarantee):**
  - `anon` querying `orders`, `payments`, `addresses`, `users`, `stock_movements`, `audit_logs`, `webhook_events` → returns **0 rows / permission denied**.
  - Customer A querying Customer B's `order_id`, `address_id`, `cart_id`, or `wishlist_id` → **0 rows**.
  - `catalog_manager` attempting Razorpay refund or role grant → **denied**.
  - `store_manager` scoped to Store A attempting stock edit on Store B (if scoped) → **denied**.
  - Public view on `product_variants` never returns `cost_paise`.
- **Ledger Immutability:** `UPDATE` / `DELETE` on `stock_movements` and `audit_logs` fails with DB error even for admin application roles.
- **Concurrent Unique-Piece Race Test:** Fire 5 parallel `create_order_with_reservation` calls for a saree with `on_hand = 1, reserved = 0`. Assert **exactly 1 succeeds** and **4 fail cleanly with `INSUFFICIENT_STOCK`**; `inventory.available` never goes negative!
- **Ledger Reconciliation Invariant:** After mixed sequence of inward + online sale + offline sale + transfer + return + cycle count, assert `SUM(quantity_delta) === inventory.on_hand`.

### 2.3 Payment & Webhook Testing (Razorpay Test Mode + Signed Synthetic Events)
- Tampered client `amount_paise` ignored — Razorpay Order created strictly with server-calculated total.
- Invalid `razorpay_signature` rejected (`400`) without updating order/payment/stock.
- Missing / tampered `X-Razorpay-Signature` header on webhook rejected (`400`).
- Re-serializing altered JSON whitespace fails HMAC check (confirms raw-body check works!).
- Duplicate webhook delivery (same `event_id` sent 3×) produces **1** state transition, **1** `SALE_ONLINE` movement, and **1** email trigger.
- Out-of-order events (`payment.authorized` arriving after `payment.captured`) do **not** downgrade payment/order state.
- Dropped-tab simulation: customer pays in Razorpay test mode without calling client `/verify`; signed webhook alone transitions order to `paid` and deducts stock.
- Expired reservation cron checks Razorpay API before releasing hold so late-captured UPI payments stay honored.
- Partial/full refund exceeding `amount_paise - refunded_paise` rejected cleanly.

### 2.4 E2E Testing (Playwright)
- Desktop (`1440×900`) & Mobile (`360×800`, `390×844`) journeys:
  1. Homepage → Category filter → Search → Price sort → PDP → Wishlist → Cart → Checkout → Test payment → Order Confirmation.
  2. Guest cart → Login → Cart merges cleanly without losing items or doubling quantities.
  3. 3D-enabled PDP: verify 2D poster renders immediately (`LCP` unblocked); clicking `View in 3D` loads viewer without crashing; switching to WebGL-disabled context falls back gracefully to 2D gallery.
  4. Physical store page renders verified info + appointment inquiry form validates & persists.
  5. Admin RBAC: unauthenticated redirect from `/admin`; `catalog_manager` cannot access `/admin/payments`; `store_manager` logs walk-in sale → PDP reflects updated availability immediately.

### 2.5 Accessibility & Visual Regression
- Run `@axe-core/playwright` on all key routes across mobile & desktop.
- Manual checks: keyboard-only checkout & filter drawer traversal, visible focus rings, screen-reader announcement of cart updates/form errors, `prefers-reduced-motion: reduce` disables parallax & 3D auto-motion.
- Manual color-contrast verification for `--color-sindoor`, `--color-umber`, and `--color-zari-ink` tokens against `#FAF7F2`.

### 2.6 Performance & Load Verification
- Lighthouse CI runs on production-like build: Homepage, Catalogue, 2D PDP, 3D PDP (before & after activating 3D).
- Verify non-3D routes do **not** load `three`, `@react-three/fiber`, or `@react-three/drei` chunks in Next.js bundle output.
- Simulate festive burst (e.g., k6 light smoke test against staging APIs — read-heavy catalogue + concurrent checkout holds on limited SKU).

---

## 3. Exit Criteria for Production Launch (Phase 7 → Phase 8)
- 100% pass rate on Unit, Integration, RLS negative suite, Payment/Webhook suite, and P0 E2E flows (including WebGL-disabled mode).
- Zero Critical / High unresolved security or accessibility defects.
- At least 1 verified end-to-end **Razorpay Test Mode** + controlled low-value **Live Smoke Test** (`₹1` test item or refundable internal order) completed before public launch (`[RECOMMENDATION]`).
