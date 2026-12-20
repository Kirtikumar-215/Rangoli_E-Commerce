# Functional Requirements — RANGOLI

**Phase:** 1 of 8  
**Last Updated:** 2026-12-19  
**Priority Legend:** **P0** = MVP launch-blocker | **P1** = Launch-target / High value | **P2** = Post-launch enhancement / Optional pending client approval

---

## 1. Homepage (`FR-HOME`)

| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| FR-HOME-01 | Editorial hero section showcasing a curated flagship saree collection with clear primary CTA ("Explore Collection" / "View 3D Showcase") and instant LCP image fallback | P0 | `[CONFIRMED]` |
| FR-HOME-02 | Optional interactive 3D hero showcase that lazy-loads only on capable devices without blocking initial paint or scroll | P1 | `[RECOMMENDATION]` |
| FR-HOME-03 | Category showcase carousel/grid linking directly to filtered catalogue views | P0 | `[CONFIRMED]` |
| FR-HOME-04 | Curated collection spotlights (e.g., Bridal, Festive, Handloom — admin-configurable, zero hardcoded fake collections) | P0 | `[CONFIRMED]` |
| FR-HOME-05 | Bestsellers / New Arrivals product strip with INR pricing, variant swatches, wishlist toggle, and "3D View" badge when available | P0 | `[CONFIRMED]` |
| FR-HOME-06 | Brand craft & weave storytelling band (uses verified client copy only; placeholder-gated until approved) | P1 | `[PENDING CLIENT INPUT]` |
| FR-HOME-07 | Physical retail store invitation banner (city, hours, directions CTA, appointment link) | P0 | `[CONFIRMED]` |
| FR-HOME-08 | Newsletter / festive drop signup with explicit consent checkbox (DPDP Act) | P1 | `[RECOMMENDATION]` |
| FR-HOME-09 | Global header (logo, mega-menu, search trigger, store link, wishlist badge, account, cart drawer trigger) and footer (policies, contact, social, store info) | P0 | `[CONFIRMED]` |

---

## 2. Saree Catalogue (`FR-CAT`)

| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| FR-CAT-01 | Paginated/cursor-loaded catalogue grid displaying only `active` products with genuine, verified primary image | P0 | `[CONFIRMED]` |
| FR-CAT-02 | Each product card shows: image (hover swap to pallu/secondary photo), title, category/fabric label, INR selling price (+ strikethrough MRP if discounted), color swatches, stock state (`In Stock`, `Low Stock`, `Sold Out`), and `3D` indicator badge | P0 | `[CONFIRMED]` |
| FR-CAT-03 | Support quick-view modal without leaving catalogue scroll position | P2 | `[RECOMMENDATION]` |
| FR-CAT-04 | Out-of-stock / sold-out sarees remain viewable (SEO & heirloom discovery) with disabled add-to-cart and optional "Notify Me" / "Inquire at Store" action | P1 | `[RECOMMENDATION]` |
| FR-CAT-05 | Support SEO-friendly canonical URLs and dynamic server-rendered metadata (OpenGraph + Product JSON-LD structured data) | P0 | `[RECOMMENDATION]` |

---

## 3. Categories and Collections (`FR-TAX`)

| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| FR-TAX-01 | Hierarchical categories (`parent_id` supported, e.g., Silk → Kanjeevaram) with unique slug, banner image, SEO meta, and sort order | P0 | `[CONFIRMED]` |
| FR-TAX-02 | Many-to-many curated Collections allowing a saree to belong to multiple collections (e.g., Bridal + Banarasi + New Arrivals) | P0 | `[CONFIRMED]` |
| FR-TAX-03 | Dedicated landing pages `/categories/[slug]` and `/collections/[slug]` with editorial intro copy and scoped filters | P0 | `[CONFIRMED]` |
| FR-TAX-04 | Time-bounded featured collections (`starts_at`, `ends_at`) for festive launches | P2 | `[RECOMMENDATION]` |

---

## 4. Search and Filters (`FR-SRC`)

| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| FR-SRC-01 | Full-text search across product name, SKU, fabric, weave, origin, color, category, and description (PostgreSQL `tsvector` + trigram/GIN index for v1; zero extra paid search infra needed initially) | P0 | `[RECOMMENDATION]` |
| FR-SRC-02 | Predictive instant search overlay with recent/popular suggestions and product thumbnails | P1 | `[RECOMMENDATION]` |
| FR-SRC-03 | Faceted multi-select filters synced to URL query params (shareable/bookmarkable): Category, Collection, Fabric, Weave/Craft, Occasion, Color family, Price range (₹), Availability (Online / In-Store / In-Stock), 3D Experience Available | P0 | `[CONFIRMED]` |
| FR-SRC-04 | Sort options: Featured, Newest, Price: Low→High, Price: High→Low, Bestselling | P0 | `[CONFIRMED]` |
| FR-SRC-05 | Active filter chips with single-click remove and "Clear All"; zero-results state with helpful suggestions | P0 | `[RECOMMENDATION]` |

---

## 5. Product Details (`FR-PDP`)

| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| FR-PDP-01 | Multi-angle genuine photo gallery (drape, pallu, border, blouse piece, texture macro) with pinch/hover zoom and keyboard navigation | P0 | `[CONFIRMED]` |
| FR-PDP-02 | Variant selector (color / weave finish / optional blouse option) dynamically updating SKU, price, gallery images, 3D model preset, and live stock status | P0 | `[CONFIRMED]` |
| FR-PDP-03 | Detailed saree specifications panel: fabric, weave, origin, zari/work, saree length, blouse piece details, weight, translucency, care instructions, HSN/GST summary, authenticity note | P0 | `[CONFIRMED]` |
| FR-PDP-04 | Indian PIN code delivery serviceability & estimated dispatch indicator (mock/table-based until courier API confirmed `[PENDING CLIENT INPUT]`) | P1 | `[RECOMMENDATION]` |
| FR-PDP-05 | Channel availability display: Online stock state + Physical Store availability indicator (exact store count hidden or bucketed per client preference) | P0 | `[CONFIRMED]` |
| FR-PDP-06 | Actions: Add to Cart, Buy Now (optional P1), Add/Remove Wishlist, Share, "Book Store Viewing" / WhatsApp inquiry (`[PENDING CLIENT INPUT]`) | P0 | `[CONFIRMED]` |
| FR-PDP-07 | Verified customer reviews & ratings section (only verified purchasers can submit review badge) | P1 | `[CONFIRMED]` |
| FR-PDP-08 | Related sarees / "Complete the Look" recommendations (curated or same-category/collection) | P1 | `[RECOMMENDATION]` |
| FR-PDP-09 | Color accuracy disclaimer noting slight variance due to handloom nature & screen calibration | P0 | `[RECOMMENDATION]` |

---

## 6. 3D Product Experience (`FR-3D`)

| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| FR-3D-01 | Interactive 3D saree viewer on 3D-enabled PDPs allowing orbit, clamped zoom, pan limits, and camera presets (Full Drape, Pallu Focus, Border Macro) | P0 | `[CONFIRMED]` |
| FR-3D-02 | Fabric sheen, anisotropic silk-like highlight, normal/roughness detail, and metallic zari appearance rendered via PBR GLB materials | P0 | `[CONFIRMED]` |
| FR-3D-03 | Optional subtle fabric drape/sway animation toggle (respecting `prefers-reduced-motion`) | P1 | `[CONFIRMED]` |
| FR-3D-04 | Lighting preset switcher (Daylight / Warm Festive Evening) for realistic color evaluation | P1 | `[RECOMMENDATION]` |
| FR-3D-05 | Lazy loading: 2D poster shown immediately; WebGL canvas & GLB downloaded only on user activation or idle viewport trigger | P0 | `[CONFIRMED]` |
| FR-3D-06 | Graceful fallback: automatic fallback to high-res 2D gallery when WebGL unavailable, GPU context lost, low-tier mobile memory threshold hit, or GLB fails to load | P0 | `[CONFIRMED]` |
| FR-3D-07 | Asset quality gates: Draco mesh compression + KTX2/Basis textures within documented mobile/desktop budgets ([ASSET_PIPELINE.md](../3d/ASSET_PIPELINE.md)) | P0 | `[CONFIRMED]` |

---

## 7. Wishlist (`FR-WSH`)

| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| FR-WSH-01 | Add/remove product variants to/from persistent Wishlist for authenticated users (DB-backed) | P0 | `[CONFIRMED]` |
| FR-WSH-02 | Guest wishlist support in `localStorage` with automatic merge into DB upon login/signup | P1 | `[RECOMMENDATION]` |
| FR-WSH-03 | Dedicated `/wishlist` page displaying saved items, current INR price, live stock badge, "Move to Cart", and remove action | P0 | `[CONFIRMED]` |

---

## 8. Shopping Cart (`FR-CART`)

| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| FR-CART-01 | Slide-over mini-cart drawer accessible from any page + full `/cart` page | P0 | `[CONFIRMED]` |
| FR-CART-02 | Guest cart persisted securely (cookie token / `localStorage` synced with server cart API on checkout/login) and authenticated cart persisted in PostgreSQL | P0 | `[CONFIRMED]` |
| FR-CART-03 | Quantity update & remove item with real-time stock validation (never allow qty > available sellable stock across active reservations) | P0 | `[CONFIRMED]` |
| FR-CART-04 | Coupon code input validated server-side against expiry, usage limits, minimum order value, and applicable categories/products | P0 | `[CONFIRMED]` |
| FR-CART-05 | Transparent INR order summary: subtotal, discount, estimated GST breakdown (CGST/SGST or IGST preview based on state), shipping estimate, grand total | P0 | `[CONFIRMED]` |
| FR-CART-06 | Optional gift message / gift wrap toggle (`[PENDING CLIENT INPUT]`) | P2 | `[RECOMMENDATION]` |
| FR-CART-07 | Re-validate prices and stock automatically when returning to cart or entering checkout; alert user clearly if a piece sold out or price changed | P0 | `[CONFIRMED]` |

---

## 9. Checkout (`FR-CHK`)

| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| FR-CHK-01 | Clean, distraction-free multi-step or accordion checkout: Contact → Shipping/Billing Address → Delivery Method → Coupon/Review → Payment | P0 | `[CONFIRMED]` |
| FR-CHK-02 | Indian address validation: full name, 10-digit mobile (`+91`), 6-digit PIN code, city, state dropdown (all Indian states/UTs for GST place-of-supply), street/landmark, optional GSTIN for B2B buyers | P0 | `[CONFIRMED]` |
| FR-CHK-03 | Support choosing delivery fulfillment: Standard Pan-India Shipping vs. Physical Store Pickup (`[PENDING CLIENT INPUT]` — feature-flagged until client confirms) | P1 | `[PENDING CLIENT INPUT]` |
| FR-CHK-04 | Support guest checkout OR authenticated checkout (`[PENDING CLIENT INPUT]`; architecture supports both via verified email/phone) | P0 | `[CONFIRMED]` |
| FR-CHK-05 | Atomic checkout creation: server recalculates **all** totals, locks/reserves stock with TTL (15 min default `[RECOMMENDATION]`), generates immutable order snapshot + Razorpay order | P0 | `[CONFIRMED]` |
| FR-CHK-06 | Idempotency key on checkout submission to prevent duplicate orders on double-click or slow mobile networks | P0 | `[RECOMMENDATION]` |
| FR-CHK-07 | Dedicated Order Confirmation page displaying order number, itemized summary, payment status, estimated dispatch, and invoice link (only after verified payment or authorized status) | P0 | `[CONFIRMED]` |

---

## 10. Customer Accounts (`FR-ACC`)

| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| FR-ACC-01 | Signup, login, logout, password reset via Supabase Auth (email/password + magic link/OTP option `[PENDING CLIENT INPUT]`) | P0 | `[CONFIRMED]` |
| FR-ACC-02 | Profile management (name, phone, email verification status, communication consent preferences) | P0 | `[CONFIRMED]` |
| FR-ACC-03 | Address book CRUD (multiple shipping/billing addresses, default flag) | P0 | `[CONFIRMED]` |
| FR-ACC-04 | Order history list & order detail view (status timeline, items snapshot, payment ref, invoice download, tracking link) | P0 | `[CONFIRMED]` |
| FR-ACC-05 | Self-service cancellation (only while order is `pending_payment` / pre-dispatch `confirmed`) and return/exchange request form | P1 | `[RECOMMENDATION]` |
| FR-ACC-06 | DPDP Act data rights: export personal data summary & request account deletion/anonymization (retaining legally required tax invoice records) | P0 | `[RECOMMENDATION]` |

---

## 11. Online Payments (`FR-PAY`)

| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| FR-PAY-01 | Razorpay Checkout integration supporting INR: UPI (GPay, PhonePe, Paytm, BHIM), Debit/Credit Cards, Netbanking, Wallets | P0 | `[CONFIRMED]` |
| FR-PAY-02 | Server-side Razorpay Order creation strictly using server-computed `amount_paise` (never trusting client amount) | P0 | `[CONFIRMED]` |
| FR-PAY-03 | Server-side payment signature verification (`HMAC-SHA256` with `timingSafeEqual`) after checkout callback | P0 | `[CONFIRMED]` |
| FR-PAY-04 | Authoritative Razorpay Webhook endpoint (`order.paid`, `payment.authorized`, `payment.captured`, `payment.failed`, `refund.processed`) verifying raw-body HMAC signature + idempotent event log | P0 | `[CONFIRMED]` |
| FR-PAY-05 | Graceful handling of dropped network / closed browser tab after UPI payment: order reconciles via webhook and notifies customer | P0 | `[CONFIRMED]` |
| FR-PAY-06 | Full and partial Razorpay refunds initiated solely by authorized Admin roles, logged with reason & audit trail | P1 | `[CONFIRMED]` |
| FR-PAY-07 | Cash on Delivery (COD) support — **feature-flagged off** until client approves rules/caps/verification `[PENDING CLIENT INPUT]` | P2 | `[PENDING CLIENT INPUT]` |

---

## 12. Order Management (`FR-ORD`)

| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| FR-ORD-01 | Explicit order state machine (`pending_payment` → `paid` / `confirmed` → `packed` → `shipped` → `delivered`, plus `payment_failed`, `cancelled`, `return_requested`, `returned`, `refunded`) | P0 | `[CONFIRMED]` |
| FR-ORD-02 | Immutable price, title, SKU, HSN, GST, and address snapshot stored on `orders` / `order_items` at purchase time | P0 | `[CONFIRMED]` |
| FR-ORD-03 | Sequential GST-compliant tax invoice number generation (financial-year prefixed, client CA format `[PENDING CLIENT INPUT]`) and downloadable invoice PDF | P0 | `[RECOMMENDATION]` |
| FR-ORD-04 | Tracking number / courier partner assignment and customer-facing timeline updates | P0 | `[CONFIRMED]` |
| FR-ORD-05 | Internal admin order notes (never exposed to customers) | P1 | `[RECOMMENDATION]` |

---

## 13. Physical Store (`FR-STR`)

| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| FR-STR-01 | Dedicated `/store` page presenting store details, hours, directions/map, phone, and bridal styling info (`[PENDING CLIENT INPUT]` — no fabricated address) | P0 | `[CONFIRMED]` |
| FR-STR-02 | Support one or multiple `store_locations` (`ONLINE_WAREHOUSE`, `PHYSICAL_STORE`) in the database schema | P0 | `[CONFIRMED]` |
| FR-STR-03 | Store appointment / private viewing request form storing inquiry in DB & notifying staff | P1 | `[RECOMMENDATION]` |
| FR-STR-04 | Optional Reserve-in-Store / Click-and-Collect workflow (feature-flagged pending client confirmation) | P2 | `[PENDING CLIENT INPUT]` |
| FR-STR-05 | Staff offline-sale entry screen in Admin to deduct walk-in sales from shared inventory immediately | P0 | `[CONFIRMED]` |

---

## 14. Inventory (`FR-INV`)

| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| FR-INV-01 | Variant-by-location inventory tracking (`on_hand`, `reserved`, computed `available = on_hand - reserved`) | P0 | `[CONFIRMED]` |
| FR-INV-02 | Immutable, append-only `stock_movements` ledger recording every online sale, offline store sale, purchase inward, return, transfer, damage/loss, reservation, and manual cycle-count adjustment | P0 | `[CONFIRMED]` |
| FR-INV-03 | Zero negative sellable stock invariant enforced atomically inside PostgreSQL transactions/RPCs (`SELECT ... FOR UPDATE` / `CHECK` constraints) | P0 | `[CONFIRMED]` |
| FR-INV-04 | Low-stock threshold alerts configurable per variant/location | P1 | `[CONFIRMED]` |
| FR-INV-05 | Bulk CSV stock import/reconciliation tool for physical store end-of-day sync (preview + diff validation before commit, full movement audit) | P1 | `[RECOMMENDATION]` |
| FR-INV-06 | Pluggable adapter interface for future POS integration without blocking v1 | P2 | `[CONFIRMED]` |

---

## 15. Admin Dashboard (`FR-ADM`)

| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| FR-ADM-01 | Role-gated `/admin` portal enforcing RBAC (`super_admin`, `store_manager`, `catalog_manager`, `support_agent`) with server-side auth & RLS checks | P0 | `[CONFIRMED]` |
| FR-ADM-02 | Executive overview KPIs: sales revenue (₹), orders by status, online vs. offline movement summary, low-stock alerts, pending returns | P0 | `[CONFIRMED]` |
| FR-ADM-03 | Product, Variant, Category & Collection CRUD with draft/publish workflow, HSN/GST fields, image upload/ordering, and image-to-variant verification | P0 | `[CONFIRMED]` |
| FR-ADM-04 | 3D Asset manager: upload optimized `.glb` + poster, validate file size budget, bind to product/variant, preview in viewer, toggle `has_3d` | P1 | `[CONFIRMED]` |
| FR-ADM-05 | Inventory & Stock Movement console: adjust stock (mandatory reason), record offline store sale, transfer between locations, view immutable ledger history, export CSV | P0 | `[CONFIRMED]` |
| FR-ADM-06 | Order & Payment console: search/filter orders, view Razorpay payment & webhook event logs, update fulfillment status, enter courier tracking, issue refunds | P0 | `[CONFIRMED]` |
| FR-ADM-07 | Coupon/Promotion CRUD (percent/flat INR, caps, min spend, valid window, usage limit, category/product scope) | P0 | `[CONFIRMED]` |
| FR-ADM-08 | Customer lookup (privacy-scoped by role), Review moderation (approve/hide/respond), Store appointment queue | P1 | `[CONFIRMED]` |
| FR-ADM-09 | Admin audit log viewer showing who changed prices, stock, roles, orders, or refunds and when | P0 | `[RECOMMENDATION]` |
| FR-ADM-10 | Store & Policy CMS editor (or version-controlled config) for store hours, banners, and policy pages | P2 | `[RECOMMENDATION]` |

---

## 16. Notifications (`FR-NTF`)

| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| FR-NTF-01 | Transactional email notifications: Welcome/verification, Password reset, Order confirmation (+ invoice link), Payment failed/retry, Shipped (tracking link), Delivered, Cancelled, Refund processed | P0 | `[CONFIRMED]` |
| FR-NTF-02 | Admin operational alerts: New paid order, Low-stock alert, Payment mismatch/webhook failure, New store appointment/return request | P1 | `[CONFIRMED]` |
| FR-NTF-03 | Optional SMS / WhatsApp Business transactional updates (provider `[PENDING CLIENT INPUT]`; cleanly abstracted behind notification interface) | P2 | `[PENDING CLIENT INPUT]` |
| FR-NTF-04 | Notification delivery log table recording status, template, recipient hash/ref, provider message ID, and retry state (no secrets/full PII in logs) | P1 | `[RECOMMENDATION]` |

---

## 17. Policies & Legal Pages (`FR-POL`)

| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| FR-POL-01 | Dedicated accessible pages for: Privacy Policy (DPDP Act 2023 compliant), Terms of Service, Shipping & Delivery Policy, Returns/Exchanges/Cancellation Policy, Payment & Security Info, Cookie/Storage Notice, Grievance Officer Contact (Indian E-Commerce Rules) | P0 | `[CONFIRMED]` |
| FR-POL-02 | All legal entity names, registered addresses, GSTIN, grievance officer name/email/phone sourced strictly from verified client inputs (`[PENDING CLIENT INPUT]`) | P0 | `[CONFIRMED]` |
| FR-POL-03 | Footer and Checkout links to applicable Terms, Privacy, and Returns policies with version timestamp (`effective_date`) | P0 | `[RECOMMENDATION]` |
