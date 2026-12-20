# Business Requirements — RANGOLI

**Phase:** 1 of 8  
**Last Updated:** 2026-12-19 (Revised in Phase 1.1 Technical Verification)  
**Source:** Phase 1 Master Brief + Indian Omnichannel Saree Retail Domain Analysis

---

## 1. Business Objectives

| ID | Objective | Success Metric (KPI Target — `[RECOMMENDATION]`) | Notes |
| :--- | :--- | :--- | :--- |
| BO-01 | Establish a trusted, luxury digital storefront reflecting RANGOLI's physical-store heritage | Brand/client sign-off on visual quality; bounce rate & PDP engagement | Client to confirm target brand positioning & price band `[PENDING CLIENT INPUT]` |
| BO-02 | Drive direct-to-consumer online saree sales across India (INR) | Checkout completion rate ≥ 2.5–4% of qualified PDPs; < 1% payment verification failures | Baseline to be calibrated after launch |
| BO-03 | Increase buyer confidence for high-value sarees via rich photography + 3D fabric inspection | Higher add-to-cart rate and lower "mismatch/not as expected" return rate on 3D-enabled SKUs | Compare 3D-enabled vs. 2D-only SKUs in analytics |
| BO-04 | Unify online and physical-store customer discovery and stock accuracy | Zero oversells caused by unlogged store sales; ≥ 98% physical-vs-system stock reconciliation accuracy | Manual/CSV stock reconciliation in v1 unless POS API confirmed |
| BO-05 | Empower non-technical staff to manage catalogue, stock movements, orders, and promotions safely | Admin able to add a SKU, adjust store stock, and update shipment status without developer help | Requires Phase 6 training & SOPs |
| BO-06 | Ensure regulatory readiness for Indian ecommerce | 100% GST-mapped HSN codes on invoices; DPDP Act-compliant privacy notice & consent logs | Client CA & legal advisor to confirm exact policies |

---

## 2. Target Customers & Personas

> All personas are `[ASSUMPTION]` derived from typical Indian premium saree ecommerce buyers and must be refined with RANGOLI's actual retail customer profile during client discovery.

| Persona | Profile | Core Needs | Key Friction / Risk | Channels |
| :--- | :--- | :--- | :--- | :--- |
| **P1 — Bridal & Wedding Shopper** | Brides, mothers of the bride, close family shopping for weddings/receptions (₹15,000–₹1,50,000+ `[ASSUMPTION]`) | Authentic silk/zari assurance, pallu & border detail, blouse options, video/store consultation, insured delivery | Fear of color shift, fake silk, delayed shipping before event date | Online discovery → Physical store visit or high-trust online checkout |
| **P2 — Festive & Occasion Buyer** | Working professionals & homemakers buying for Diwali, Durga Puja, Ugadi, Pongal, family functions | Fast filtering by fabric/color/occasion/price, UPI checkout, clear exchange policy, quick delivery | Slow mobile pages, unclear stock availability, confusing cart totals | Primarily mobile web (`[ASSUMPTION]`: 70%+ traffic) |
| **P3 — Heritage & Handloom Collector** | Discerning buyers appreciating Kanjeevaram, Banarasi, Chanderi, Paithani, Tussar, Jamdani craft | Loom origin, weave notes, fabric GSM/feel, care instructions, authenticity certification (e.g., Silk Mark if applicable `[PENDING CLIENT INPUT]`) | Generic ecommerce templates with sparse craft metadata | Desktop + tablet editorial browsing |
| **P4 — Gift Buyer / NRI Family Member** | Buyers gifting sarees to relatives within India (international shipping `[PENDING CLIENT INPUT]`) | Gift packaging note, separate billing/shipping address, reliable tracking, easy exchanges | Lack of trust or missing gift options | Desktop/mobile |
| **P5 — Physical Store Staff & Manager** | In-store sales associates & store manager | Quick stock lookup, recording walk-in sales/returns against shared ledger, checking online pickup orders | Double-selling unique heirloom pieces; complex software | Tablet/desktop Admin Console |
| **P6 — Platform Admin / Owner** | Business owner & catalogue/operations managers | Full visibility of orders, payments, refunds, low-stock alerts, coupons, collections, audit logs | Unreconciled Razorpay settlements or broken product imagery | Desktop Admin Console |

---

## 3. Sales Channels & Omnichannel Model

| Channel | Role in v1 | Inventory Relationship | Status |
| :--- | :--- | :--- | :--- |
| **Online Storefront (Web / Mobile Web)** | 24/7 pan-India D2C catalog, 3D showcase, wishlist, checkout, Razorpay payments | Draws from `ONLINE` or `SHARED` warehouse/store location stock with checkout reservation | `[CONFIRMED]` |
| **Physical Retail Store** | Walk-in browsing, bridal/styling trials, offline billing, returns, potential order pickup (`[PENDING CLIENT INPUT]`) | Tracked as a distinct `store_locations` record (`PHYSICAL_STORE`). Walk-in sales reduce stock via auditable `stock_movements` | `[CONFIRMED]` channel; `[PENDING CLIENT INPUT]` POS status |
| **Assisted / WhatsApp Styling Inquiry** | Optional high-value bridal inquiry CTA (`[RECOMMENDATION]`) | Does **not** bypass ledger; orders fulfilled via admin/online checkout | `[PENDING CLIENT INPUT]` |
| **Marketplaces (Amazon/Myntra/etc.)** | **Out of scope** for Phase 1–8 v1 | N/A | `[ASSUMPTION]` |
| **Native iOS / Android Apps** | **Out of scope** for v1 (responsive PWA-ready web first) | N/A | `[ASSUMPTION]` |

### Physical-Store Inventory Investigation Mandate
Per project rule `[CONFIRMED]`: **Do not assume a POS integration exists.** During Phase 1→2 discovery, confirm with the client:
1. Does the physical store use billing/POS software (e.g., Tally, Vyapar, Ginesys, Marg, Zoho Books, custom, or manual register)?
2. Are online and offline inventories pulled from the **same physical racks** (shared pool) or **separate allocated pools**?
3. How many physical store locations exist today (single flagship vs. multi-branch)?
4. What is the acceptable latency for updating offline sales (real-time barcode scan, end-of-day CSV, or manual admin entry)?

---

## 4. Product Catalogue Structure (Domain Model — No Fabricated SKUs)

> Actual SKU names, prices, weaves, imagery, and counts are **`[PENDING CLIENT INPUT]`**. Below is the **structural taxonomy** the platform supports.

### 4.1 Supported Saree Categories (Illustrative Taxonomy — Client to Confirm Active List)
- Silk Sarees (e.g., Kanjeevaram, Banarasi, Tussar, Mysore, Patola, Muga — client to confirm carried weaves)
- Handloom & Heritage Cotton (e.g., Chanderi, Maheshwari, Jamdani, Tant, Sambalpuri, Linen)
- Lightweight / Drape Sarees (Organza, Georgette, Chiffon, Crepe, Tissue)
- Bridal & Heirloom Editions
- Festive & Party Wear
- Ready-to-Wear / Pre-Stitched (optional `[PENDING CLIENT INPUT]`)
- Accessories / Unstitched Blouse Pieces (optional `[PENDING CLIENT INPUT]`)

### 4.2 Curated Collections (Merchandised Cross-Category Groupings)
- Seasonal launches, Wedding/Bridal Edit, Festive Edit, New Arrivals, Bestsellers, Limited/One-of-a-Kind Heirloom Pieces, Artisan Spotlight (client-configured in Admin).

### 4.3 Saree-Specific Attributes
Every product/variant must support:
- **Core Identity:** Name, slug, SKU, category, collections, description, weave/craft story, status (`draft`, `active`, `archived`).
- **Textile Metadata:** Fabric composition, weave type, craft region/origin, zari/work type, motif style, pallu description, border description, saree length (meters), blouse piece included (`boolean` + length/notes), pre-stitched (`boolean`), weight category (light/medium/heavy), translucency/sheer level, wash/care instructions, authenticity tag (e.g., Silk Mark / Handloom Mark ID if applicable).
- **Variant Attributes:** Color name + hex swatch, finish/border variant, optional blouse stitching/fall-and-pico add-on (`[PENDING CLIENT INPUT]` if offered online), MRP (`paise`), selling price (`paise`), cost price (`paise`, admin-only), HSN code (e.g., `5007` silk, `5208` cotton, `5407` synthetic — **client CA must verify!**), GST rate (`bps`/percent).
- **Media:** Genuine high-resolution multi-angle photographs (full drape, pallu close-up, border macro, blouse piece, texture swatch, optional video), strictly bound to `product_id` / `variant_id`.
- **3D Metadata:** Optional `has_3d`, GLB asset URL, poster image URL, default camera preset, LOD level, animation clip config.

### 4.4 Unique / One-of-a-Kind vs. Multi-Stock SKUs
Premium sarees often have `quantity = 1` (single handwoven heirloom) alongside multi-unit dye/design runs (`quantity > 1`). The inventory design must handle **both** cleanly with atomic reservation locks to prevent concurrent double-sales.

---

## 5. Key Customer Journeys

### J1 — Browse & Discover (2D Fast Path, Mobile-First)
1. Customer lands on Homepage → explores editorial hero, categories, featured collections.
2. Uses Search or Collection filters (category, fabric, color, occasion, price range in ₹, in-stock toggle, 3D-available filter).
3. Views responsive PDP gallery, weave details, shipping/PIN-code check, and care notes.
4. Saves to Wishlist (guest prompt/merge on login) or adds variant directly to Cart.

### J2 — Interactive 3D Saree Inspection (Progressive Enhancement)
1. Customer opens a 3D-enabled PDP (or clicks "View in 3D" trigger).
2. High-res 2D poster displays immediately; R3F canvas loads lazily on explicit request or viewport intersection on capable devices.
3. User orbits, zooms to zari/pallu details, switches lighting mood (warm evening / neutral daylight), toggles gentle drape/breeze motion, or switches color variant if supported.
4. If device lacks WebGL, is low-memory, prefers reduced motion, or GLB fails to load, viewer seamlessly presents the 2D multi-angle gallery with zero error banners blocking purchase.

### J3 — Authenticated / Guest Checkout & Server-Verified Payment
1. Customer reviews Cart (quantities checked against live stock, optional coupon applied, INR GST-inclusive/exclusive breakdown displayed per client tax decision `[PENDING CLIENT INPUT]`).
2. Enters/selects shipping & billing address (with Indian PIN code validation) and contact details. Guest checkout policy: `[PENDING CLIENT INPUT]` (architecture supports both authenticated and email/phone-verified guest checkout).
3. Server validates prices, coupons, stock, and GST — **creates an atomic `inventory_reservations` hold** (e.g., 15 minutes) and creates a Razorpay Order (`amount` in `paise`, `currency: "INR"`).
4. Customer completes payment in Razorpay Checkout modal (UPI / Card / Netbanking / Wallet).
5. Server verifies Razorpay signature (`HMAC-SHA256`) **and** reconciles via signed Razorpay webhook (`order.paid` / `payment.captured`).
6. On verified payment: order transitions to `confirmed`/`paid`, reservation converts to `SALE_ONLINE` stock movement ledger entry, invoice number is generated, and confirmation email/SMS/WhatsApp notification (`[PENDING CLIENT INPUT]`) is queued.
7. On failure/abandonment/timeout: scheduled reconciliation releases expired reservations back to available stock; order marked `payment_failed` or `cancelled`.

### J4 — Physical Store Visit & Omnichannel Purchase
1. Customer views Store Locator page (address, hours, map embed `[PENDING CLIENT INPUT]`), checks whether a saree is available in-store (`available_in_store` badge — exact count optionally obfuscated as "In Stock" / "Last Piece").
2. Optionally submits an appointment/styling inquiry (`[RECOMMENDATION]`).
3. If customer buys in-store, staff records the offline sale against the `PHYSICAL_STORE` location in Admin (or syncs via CSV/future POS adapter), writing an immutable `SALE_OFFLINE` movement entry so the website reflects unavailability promptly.

### J5 — Order Tracking, Returns & Exchanges
1. Customer logs into Account → Orders → sees status timeline, invoice PDF download, courier tracking link.
2. Requests return/exchange within client-defined window (`[PENDING CLIENT INPUT]` — e.g., defective/wrong item vs. change-of-mind policy).
3. Admin reviews request, approves/rejects, initiates Razorpay refund (if prepaid) or store credit/exchange, and logs `RETURN_ONLINE` / `RETURN_OFFLINE` stock movement upon physical inspection.

---

## 6. Core Business Workflows

| Workflow | Trigger | Owner | Key Control / Invariant |
| :--- | :--- | :--- | :--- |
| **WF-01: Catalogue Onboarding** | New saree batch received | Catalogue Manager / Admin | Genuine photos uploaded & verified per variant before status → `active`; valid HSN required |
| **WF-02: Stock Inward (GRN)** | Supplier/weaver delivery | Store / Inventory Manager | Append-only `PURCHASE_IN` stock movement increases `on_hand` atomically |
| **WF-03: Online Order Fulfillment** | Verified `paid` order | Operations Manager | Pack → attach invoice → dispatch → courier AWB → deliver → close |
| **WF-04: Walk-In Store Sale** | Customer purchases in-store | Store Staff | `SALE_OFFLINE` movement logged with staff user ID & external bill ref (no POS assumption) |
| **WF-05: Online-to-Store Transfer** | Rebalancing shared stock | Store Manager | Paired `TRANSFER_OUT` (source) + `TRANSFER_IN` (destination) under one transaction/reference |
| **WF-06: Stock Cycle Count** | Periodic physical audit | Store Manager + Admin | `ADJUSTMENT_GAIN` / `ADJUSTMENT_LOSS` requires mandatory `reason` note & approval trail |
| **WF-07: Payment Reconciliation** | Daily / Webhook retry | Finance / Admin | Unmatched Razorpay settlements flagged; duplicate webhooks ignored idempotently |
| **WF-08: Refund & Cancellation** | Customer/admin cancel | Admin / Finance | Refund only up to captured `amount_paise`; stock restored only after physical receipt (if shipped) |

---

## 7. Open Client Business Decisions Required

See [SCOPE_AND_ASSUMPTIONS.md §5](SCOPE_AND_ASSUMPTIONS.md) for the consolidated questionnaire (`Q-01` through `Q-17`). High-priority business items:
- Price positioning & average order value (AOV) band (`Q-03`)
- Guest checkout vs. mandatory account login (`Q-06`)
- Tax-inclusive vs. tax-exclusive pricing display & exact GST/HSN confirmation by CA (`Q-05`)
- COD (Cash on Delivery) availability and caps (`Q-07`)
- Return/exchange window and fall-and-pico / blouse stitching add-on availability (`Q-08`, `Q-09`)
- Shipping zones (pan-India only vs. international) and courier partner (`Q-10`)
- Physical store POS/billing details & single vs. shared inventory pool (`Q-11`, `Q-12`)
