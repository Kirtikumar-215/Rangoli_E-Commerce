# Database Design — RANGOLI

**Phase:** 1 of 8  
**Last Updated:** 2026-12-19 (Revised in Phase 1.1 Technical Verification)  
**Engine:** Supabase PostgreSQL (PostgreSQL 15+/16+) with Row Level Security (RLS)  
**Monetary Convention:** All currency stored as **`BIGINT` integer `paise`** (`₹1.00 = 100 paise`). Zero `FLOAT`/`DOUBLE` for money. GST rates stored in **basis points** (`5% = 500 bps`).

---

## 1. Relational ER Diagram

Covers all **18 required core entities** plus **7 operational/supporting tables** (`user_roles`, `product_collections`, `inventory_reservations`, `cart_items`, `wishlist_items`, `shipment_events`, `store_appointments`; plus `webhook_events`, `audit_logs`, `notifications` described in §3).

```mermaid
erDiagram
  users ||--o{ user_roles : "has"
  roles ||--o{ user_roles : "assigned_to"
  users ||--o{ addresses : "owns"
  users ||--o| carts : "has"
  users ||--o{ wishlists : "saves"
  users ||--o{ orders : "places"
  users ||--o{ reviews : "writes"
  users ||--o{ stock_movements : "records"

  categories ||--o{ categories : "parent_of"
  categories ||--o{ products : "classifies"
  products ||--o{ product_collections : "mapped_in"
  collections ||--o{ product_collections : "contains"
  products ||--o{ product_variants : "has"
  products ||--o{ product_images : "shows"
  product_variants ||--o{ product_images : "variant_media"
  products ||--o{ reviews : "reviewed_on"

  product_variants ||--o{ inventory : "stocked_at"
  store_locations ||--o{ inventory : "holds"
  product_variants ||--o{ stock_movements : "ledger_for"
  store_locations ||--o{ stock_movements : "moved_at"
  product_variants ||--o{ inventory_reservations : "reserved_for"
  store_locations ||--o{ inventory_reservations : "held_at"

  carts ||--o{ cart_items : "contains"
  product_variants ||--o{ cart_items : "selected_in"
  wishlists ||--o{ wishlist_items : "contains"
  product_variants ||--o{ wishlist_items : "saved_as"

  orders ||--o{ order_items : "contains"
  product_variants ||--o{ order_items : "ordered_as"
  orders ||--o{ payments : "settled_by"
  orders ||--o{ inventory_reservations : "holds_stock"
  coupons ||--o{ orders : "discounts"
  orders ||--o{ reviews : "verifies"
  orders ||--o{ shipment_events : "tracked_by"
  store_locations ||--o{ orders : "pickup_or_fulfill"
  store_locations ||--o{ store_appointments : "hosts"

  users {
    uuid id PK
    text email UK
    text full_name
    text phone
    boolean is_active
    timestamptz privacy_consent_at
    timestamptz created_at
  }
  roles {
    uuid id PK
    text code UK
    text label
    text description
  }
  user_roles {
    uuid user_id PK,FK
    uuid role_id PK,FK
    uuid store_location_id FK
    uuid granted_by FK
    timestamptz granted_at
  }
  addresses {
    uuid id PK
    uuid user_id FK
    text recipient_name
    text phone
    text line1
    text line2
    text landmark
    text city
    text state_code
    text pincode
    text country_code
    text gstin_optional
    boolean is_default_shipping
    boolean is_default_billing
  }
  categories {
    uuid id PK
    uuid parent_id FK
    text name
    text slug UK
    text image_url
    int sort_order
    boolean is_active
  }
  collections {
    uuid id PK
    text name
    text slug UK
    text banner_url
    timestamptz starts_at
    timestamptz ends_at
    boolean is_featured
    boolean is_active
  }
  products {
    uuid id PK
    uuid category_id FK
    text name
    text slug UK
    text status
    text fabric
    text weave_type
    text origin_region
    text zari_type
    numeric length_meters
    boolean blouse_included
    boolean pre_stitched
    text hsn_code
    int gst_rate_bps
    boolean has_3d
    text glb_url
    text glb_mobile_url
    text poster_3d_url
    tsvector search_vector
    timestamptz published_at
  }
  product_collections {
    uuid product_id PK,FK
    uuid collection_id PK,FK
    int sort_order
  }
  product_variants {
    uuid id PK
    uuid product_id FK
    text sku UK
    text color_name
    text color_hex
    text finish_label
    bigint mrp_paise
    bigint price_paise
    bigint cost_paise
    int weight_grams
    boolean is_unique_piece
    boolean is_active
  }
  product_images {
    uuid id PK
    uuid product_id FK
    uuid variant_id FK
    text storage_path
    text alt_text
    text shot_type
    int sort_order
    boolean is_primary
    boolean verified_authentic
  }
  store_locations {
    uuid id PK
    text code UK
    text name
    text location_type
    text city
    text state_code
    text pincode
    boolean accepts_online_fulfillment
    boolean accepts_pickup
    boolean is_active
  }
  inventory {
    uuid id PK
    uuid variant_id FK
    uuid store_location_id FK
    int on_hand
    int reserved
    int low_stock_threshold
    timestamptz updated_at
  }
  stock_movements {
    uuid id PK
    uuid variant_id FK
    uuid store_location_id FK
    text movement_type
    boolean affects_on_hand
    int quantity_delta
    int balance_after
    text reference_type
    uuid reference_id
    text external_bill_ref
    text reason
    uuid created_by FK
    timestamptz created_at
  }
  inventory_reservations {
    uuid id PK
    uuid order_id FK
    uuid variant_id FK
    uuid store_location_id FK
    int quantity
    text status
    timestamptz expires_at
  }
  carts {
    uuid id PK
    uuid user_id FK
    text guest_token_hash UK
    uuid coupon_id FK
    timestamptz expires_at
  }
  cart_items {
    uuid id PK
    uuid cart_id FK
    uuid variant_id FK
    int quantity
    timestamptz updated_at
  }
  wishlists {
    uuid id PK
    uuid user_id FK
    text name
  }
  wishlist_items {
    uuid id PK
    uuid wishlist_id FK
    uuid variant_id FK
    timestamptz created_at
  }
  coupons {
    uuid id PK
    text code UK
    text discount_type
    bigint discount_value
    bigint max_discount_paise
    bigint min_order_paise
    int max_uses_total
    int max_uses_per_user
    int used_count
    timestamptz starts_at
    timestamptz ends_at
    boolean is_active
  }
  orders {
    uuid id PK
    text order_number UK
    uuid user_id FK
    text guest_email
    uuid coupon_id FK
    uuid fulfill_location_id FK
    text fulfillment_type
    text status
    text currency
    bigint subtotal_paise
    bigint discount_paise
    bigint shipping_paise
    bigint tax_paise
    bigint total_paise
    jsonb shipping_address_snapshot
    jsonb billing_address_snapshot
    text invoice_number UK
    text idempotency_key UK
    timestamptz placed_at
  }
  order_items {
    uuid id PK
    uuid order_id FK
    uuid variant_id FK
    text product_name_snapshot
    text sku_snapshot
    text hsn_code_snapshot
    int gst_rate_bps_snapshot
    int quantity
    bigint unit_price_paise
    bigint discount_paise
    bigint tax_paise
    bigint line_total_paise
  }
  payments {
    uuid id PK
    uuid order_id FK
    text provider
    text provider_order_id UK
    text provider_payment_id UK
    text method
    text status
    bigint amount_paise
    bigint refunded_paise
    text currency
    boolean signature_verified
    timestamptz verified_at
  }
  reviews {
    uuid id PK
    uuid product_id FK
    uuid user_id FK
    uuid order_id FK
    int rating
    text title
    text body
    boolean verified_purchase
    text status
    timestamptz created_at
  }
  shipment_events {
    uuid id PK
    uuid order_id FK
    text courier_name
    text awb_number
    text status
    text location
    timestamptz occurred_at
  }
  store_appointments {
    uuid id PK
    uuid store_location_id FK
    uuid user_id FK
    text customer_name
    text phone
    timestamptz preferred_at
    text status
  }
```

*(Standalone source: [diagrams/er-diagram.mmd](diagrams/er-diagram.mmd))*

---

## 2. Core Entity Specification (18 Required Domain Entities)

| # | Table | Purpose & Key Columns | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| 1 | `users` | Profile linked 1:1 to `auth.users(id)`. `email`, `full_name`, `phone`, `privacy_consent_at`, `consent_version`, `is_active`, `deleted_at` | FK `id REFERENCES auth.users(id)`; soft-anonymize on DPDP erasure |
| 2 | `roles` (+ `user_roles`) | RBAC catalog: `customer`, `support_agent`, `catalog_manager`, `store_manager`, `super_admin`. `user_roles` supports optional `store_location_id` scoping | PK `(user_id, role_id)`; never trust client-supplied role metadata |
| 3 | `categories` | Hierarchical saree taxonomy (`parent_id`, `name`, `slug`, `description`, `image_url`, `seo_title`, `seo_description`, `sort_order`, `is_active`) | `UNIQUE(slug)`, prevent self-parent (`parent_id <> id`) |
| 4 | `collections` (+ `product_collections`) | Curated merchandising edits (`name`, `slug`, `banner_url`, `starts_at`, `ends_at`, `is_featured`, `is_active`) | `UNIQUE(slug)`; composite PK `(product_id, collection_id)` |
| 5 | `products` | Saree master record: `category_id`, `name`, `slug`, `status` (`draft`/`active`/`archived`), `fabric`, `weave_type`, `origin_region`, `zari_type`, `motif`, `border_details`, `pallu_details`, `length_meters`, `blouse_included`, `blouse_notes`, `pre_stitched`, `weight_class`, `translucency`, `care_instructions`, `authenticity_note`, `hsn_code`, `gst_rate_bps`, `has_3d`, `glb_url`, `glb_mobile_url`, `poster_3d_url`, `model_3d_config jsonb`, `search_vector tsvector` | `CHECK (gst_rate_bps BETWEEN 0 AND 2800)`; `CHECK (NOT has_3d OR (glb_url IS NOT NULL AND poster_3d_url IS NOT NULL))` |
| 6 | `product_variants` | Purchasable SKU (`product_id`, `sku`, `color_name`, `color_hex`, `finish_label`, `mrp_paise`, `price_paise`, `cost_paise`, `weight_grams`, `is_unique_piece`, `is_active`) | `UNIQUE(sku)`, `CHECK (mrp_paise >= price_paise AND price_paise > 0)`, `cost_paise` excluded from public SELECT via view/column privileges |
| 7 | `product_images` | Genuine media assets (`product_id`, `variant_id`, `storage_path`, `alt_text`, `shot_type` [`full_drape`/`pallu`/`border`/`blouse`/`macro`/`detail`/`model`], `sort_order`, `is_primary`, `verified_authentic`, `verified_by`, `verified_at`) | Partial unique index ensuring at most 1 `is_primary = true` per `(product_id, COALESCE(variant_id, zero_uuid))` |
| 8 | `store_locations` | Online warehouse(s) & physical retail store(s) (`code`, `name`, `location_type` [`ONLINE_WAREHOUSE`/`PHYSICAL_STORE`/`HYBRID`], address fields, `hours_json`, `phone`, `maps_url`, `accepts_online_fulfillment`, `accepts_pickup`, `is_active`) | `UNIQUE(code)`; public view exposes only active customer-safe fields |
| 9 | `inventory` | Current snapshot per `(variant_id, store_location_id)`: `on_hand`, `reserved`, generated column `available = (on_hand - reserved)`, `low_stock_threshold`, `updated_at` | `UNIQUE(variant_id, store_location_id)`, **`CHECK (on_hand >= 0 AND reserved >= 0 AND on_hand >= reserved)`** |
| 10 | `stock_movements` | **Append-only immutable ledger**: `variant_id`, `store_location_id`, `movement_type` (`PURCHASE_IN`, `SALE_ONLINE`, `SALE_OFFLINE`, `RESERVE`, `RELEASE`, `RETURN_ONLINE`, `RETURN_OFFLINE`, `TRANSFER_IN`, `TRANSFER_OUT`, `DAMAGE_LOSS`, `ADJUSTMENT_GAIN`, `ADJUSTMENT_LOSS`), **`affects_on_hand boolean`**, `quantity_delta`, `balance_after`, `reference_type`, `reference_id`, `external_bill_ref`, `reason`, `created_by`, `created_at` | `affects_on_hand = false` for `RESERVE`/`RELEASE` (changes `reserved`, not `on_hand`); `true` for physical stock events. **NO UPDATE / DELETE allowed** (trigger + revoked privileges). `CHECK (quantity_delta <> 0)` |
| 11 | `carts` (+ `cart_items`) | Customer/guest bag (`user_id` nullable OR `guest_token_hash`, `coupon_id`, `expires_at`). Items: `(cart_id, variant_id, quantity)` | `CHECK ((user_id IS NOT NULL) <> (guest_token_hash IS NOT NULL))`, `UNIQUE(cart_id, variant_id)`, `CHECK (quantity > 0)` |
| 12 | `wishlists` (+ `wishlist_items`) | Persistent customer saved sarees (`user_id`, `name`). Items: `(wishlist_id, variant_id)` | `UNIQUE(wishlist_id, variant_id)` |
| 13 | `addresses` | Indian address book (`user_id`, `recipient_name`, `phone`, `line1`, `line2`, `landmark`, `city`, `state_code`, `pincode`, `country_code` default `'IN'`, `gstin_optional`, `is_default_shipping`, `is_default_billing`) | `CHECK (pincode ~ '^[1-9][0-9]{5}$')` for India; `CHECK (phone ~ '^(\+91)?[6-9][0-9]{9}$')` |
| 14 | `coupons` (+ `coupon_redemptions`) | Promo engine (`code`, `discount_type` [`percent`/`flat_paise`], `discount_value`, `max_discount_paise`, `min_order_paise`, `max_uses_total`, `max_uses_per_user`, `used_count`, `scope_json`, `starts_at`, `ends_at`, `is_active`) | `UNIQUE(UPPER(code))`, `CHECK (used_count <= max_uses_total OR max_uses_total IS NULL)` |
| 15 | `orders` | Order header (`order_number`, `user_id`, `guest_email`, `guest_phone`, `coupon_id`, `fulfill_location_id`, `fulfillment_type` [`shipping`/`store_pickup`], `status`, `currency` default `'INR'`, `subtotal_paise`, `discount_paise`, `shipping_paise`, `tax_paise`, `cgst_paise`, `sgst_paise`, `igst_paise`, `total_paise`, `shipping_address_snapshot`, `billing_address_snapshot`, `place_of_supply_state`, `invoice_number`, `idempotency_key`, `gift_note`, `placed_at`) | `CHECK (total_paise = subtotal_paise - discount_paise + shipping_paise + tax_paise)` (for tax-exclusive) or documented invariant for tax-inclusive once Q-05 confirmed; `UNIQUE(idempotency_key)` |
| 16 | `order_items` | Immutable line snapshots (`order_id`, `variant_id`, `product_name_snapshot`, `sku_snapshot`, `color_snapshot`, `hsn_code_snapshot`, `gst_rate_bps_snapshot`, `quantity`, `unit_price_paise`, `discount_paise`, `tax_paise`, `line_total_paise`) | `CHECK (quantity > 0)`; `ON DELETE RESTRICT` on `variant_id` to protect tax records |
| 17 | `payments` | Razorpay/payment lifecycle (`order_id`, `provider`, `provider_order_id`, `provider_payment_id`, `method`, `status` [`created`/`authorized`/`captured`/`failed`/`refunded`/`partially_refunded`], `amount_paise`, `refunded_paise`, `currency`, `signature_verified`, `verified_at`, `failure_reason`, `raw_meta_sanitized`) | `UNIQUE(provider_order_id)`, `UNIQUE(provider_payment_id)`, `CHECK (refunded_paise <= amount_paise)` |
| 18 | `reviews` | Moderated product reviews (`product_id`, `user_id`, `order_id`, `rating`, `title`, `body`, `verified_purchase`, `status` [`pending`/`approved`/`rejected`], `admin_reply`) | `CHECK (rating BETWEEN 1 AND 5)`, `UNIQUE(product_id, user_id, order_id)` |

---

## 3. Essential Supporting Operational Tables (`[RECOMMENDATION]`)

| Table | Purpose |
| :--- | :--- |
| `inventory_reservations` | Short-lived checkout holds (`order_id`, `variant_id`, `store_location_id`, `quantity`, `status` [`active`/`consumed`/`released`/`expired`], `expires_at`) preventing concurrent oversell during Razorpay checkout |
| `webhook_events` | Idempotency & retry log for Razorpay webhooks (`provider`, `event_id` UNIQUE from `x-razorpay-event-id`, `event_type`, `signature_valid`, `status` [`received`/`processing`/`processed`/`failed`], `attempts`, `processed_at`, `error_summary`) |
| `refunds` | Explicit refund audit records (`payment_id`, `order_id`, `provider_refund_id` UNIQUE, `amount_paise`, `reason`, `status` [`pending`/`processed`/`failed`], `initiated_by`, `created_at`, `processed_at`) |
| `coupon_redemptions` | Per-user/order coupon usage tracking (`coupon_id`, `order_id` UNIQUE, `user_id`, `guest_email`, `discount_paise`, `status` [`held`/`redeemed`/`released`]) |
| `audit_logs` | Immutable admin/security event trail (`actor_id`, `action`, `entity_type`, `entity_id`, `before_json`, `after_json`, `ip_hash`, `created_at`) |
| `notifications` | Outbound email/SMS/WhatsApp delivery queue & status (`channel`, `template`, `recipient_ref`, `entity_type`, `entity_id`, `status`, `provider_msg_id`, `attempts`, `sent_at`) |
| `shipment_events` | Courier tracking timeline (`order_id`, `courier_name`, `awb_number`, `status`, `location`, `occurred_at`) |
| `store_appointments` | Physical store viewing / bridal styling inquiries (`store_location_id`, `user_id`, `customer_name`, `phone`, `email`, `preferred_at`, `notes`, `status`) |
| `newsletter_subscribers` | Consent-tracked festive/drop signups (`email` UNIQUE, `consent_at`, `consent_source`, `unsubscribed_at`) |
| `invoice_sequences` | Financial-year atomic counter table for gap-free Indian GST invoice numbering (`fy_label` PK, `last_seq`) |

---

## 4. Recommended Indexes (Performance & RLS Scaling)

```sql
-- RLS & user-scoping indexes (CRITICAL to prevent seq scans under RLS)
CREATE INDEX idx_addresses_user_id           ON addresses(user_id);
CREATE INDEX idx_carts_user_id               ON carts(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_wishlists_user_id           ON wishlists(user_id);
CREATE INDEX idx_orders_user_id_placed_at    ON orders(user_id, placed_at DESC);
CREATE INDEX idx_user_roles_user_id          ON user_roles(user_id);
CREATE INDEX idx_reviews_user_id             ON reviews(user_id);

-- Catalogue, filtering & search
CREATE INDEX idx_products_category_status    ON products(category_id, status) WHERE status = 'active';
CREATE INDEX idx_products_has_3d             ON products(has_3d) WHERE status = 'active' AND has_3d = true;
CREATE INDEX idx_products_search_gin         ON products USING GIN (search_vector);
CREATE INDEX idx_products_name_trgm          ON products USING GIN (name gin_trgm_ops);
CREATE INDEX idx_variants_product_active     ON product_variants(product_id, price_paise) WHERE is_active = true;
CREATE INDEX idx_prod_collections_coll_sort  ON product_collections(collection_id, sort_order);
CREATE INDEX idx_product_images_product_sort ON product_images(product_id, variant_id, sort_order);

-- Inventory, reservations & ledger
CREATE INDEX idx_inventory_low_stock         ON inventory(store_location_id, variant_id) WHERE (on_hand - reserved) <= low_stock_threshold;
CREATE INDEX idx_movements_variant_time      ON stock_movements(variant_id, created_at DESC);
CREATE INDEX idx_movements_location_time     ON stock_movements(store_location_id, created_at DESC);
CREATE INDEX idx_reservations_expiring       ON inventory_reservations(expires_at) WHERE status = 'active';

-- Orders, payments & moderation
CREATE INDEX idx_orders_status_placed        ON orders(status, placed_at DESC);
CREATE INDEX idx_order_items_order_id        ON order_items(order_id);
CREATE INDEX idx_payments_order_id           ON payments(order_id);
CREATE INDEX idx_reviews_product_approved    ON reviews(product_id, created_at DESC) WHERE status = 'approved';
CREATE INDEX idx_audit_logs_entity_time      ON audit_logs(entity_type, entity_id, created_at DESC);
```

---

## 5. Critical Business Invariants (Enforced in DB Layer)

1. **No Negative Sellable Stock:** `inventory.on_hand >= 0`, `inventory.reserved >= 0`, and `on_hand >= reserved` enforced via `CHECK` constraints and row-level locking (`SELECT ... FOR UPDATE` ordered by `variant_id` to prevent deadlocks).
2. **Ledger Reconciliation:** For every `(variant_id, store_location_id)`, `SUM(stock_movements.quantity_delta WHERE affects_on_hand)` **must equal** `inventory.on_hand`. Verified by nightly reconciliation query.
3. **Immutable History:** `stock_movements` and `audit_logs` disallow `UPDATE` and `DELETE` via DB trigger + role privileges. Corrections require compensating adjustment rows with mandatory `reason`.
4. **No Fake Active Products:** Products cannot transition to `status = 'active'` unless they have ≥ 1 active variant with `price_paise > 0`, valid `hsn_code`, and ≥ 1 `verified_authentic = true` primary image (enforced via publish validation check / DB trigger).
5. **Server-Derived Money & Order Snapshots:** Order totals, coupon discounts, and GST splits are computed exclusively inside trusted server RPCs; historical `order_items` snapshots are never mutated by later catalogue price/HSN edits.
6. **Single-Sale Verification & Idempotency:** A `payment.captured` / `order.paid` event transitions `orders.status` from `pending_payment` → `paid` **at most once**; duplicate callbacks/webhooks are no-ops.
7. **Coupon Integrity:** `used_count` increments atomically within the order-confirmation transaction (or held safely with reservation release on expiry).
8. **Unique Heirloom & One-of-One SKU Safety:** When `product_variants.is_unique_piece = true`:
   - Enforce `SUM(inventory.on_hand)` ≤ 1 across active locations via operational/RPC guard (piece lives in exactly one physical location at a time!).
   - Online reservation caps quantity strictly at `1` across all active `inventory_reservations`.
   - Offline walk-in sale RPC checks `reserved > 0` first and alerts staff (`RESERVED_BY_ONLINE_CHECKOUT`) so a store associate never hands over a piece currently mid-payment online.
9. **Cancellation & Return Stock Rules:**
   - Pre-dispatch cancellation (before `shipped`): transitions order → `cancelled`, restores `on_hand` via `RETURN_ONLINE` / compensating movement (or releases `reserved` via `RELEASE` if still `pending_payment`), and queues Razorpay refund if paid.
   - Post-dispatch return: `on_hand` is **never** restored when customer merely clicks "Request Return"; stock increases via `RETURN_ONLINE` **only after** physical receipt & QC inspection pass in Admin (damaged pieces log `DAMAGE_LOSS` instead).
10. **GST Tax-Inclusive vs. Tax-Exclusive Note:** Exact formula for `cgst_paise` / `sgst_paise` / `igst_paise` (intra-state vs. inter-state vs. store's registered state) **depends on client confirmation of `Q-02` & `Q-05`**. Do not hardcode GST state or HSN slabs in Phase 2 until CA verifies!

---

## 6. GST / HSN Saree Classification Reminder (`[ASSUMPTION]` — Verify with Client CA)

Per Indian GST fabric rules, unstitched sarees are classified as **woven fabrics** (Chapters 50, 52, 54), not readymade apparel (Chapters 61/62):
- **HSN `5007`:** Woven fabrics of natural silk (e.g., Kanjeevaram, Banarasi, Tussar)
- **HSN `5208`:** Woven fabrics of cotton (≥85% cotton, e.g., Tant, Chanderi cotton, Sambalpuri cotton)
- **HSN `5407`:** Woven fabrics of synthetic filament yarn (e.g., Georgette, Chiffon, Crepe, Art Silk)
- **Exception watch-out:** Pre-stitched sarees or heavily embroidered/stitched designer blouses sold as apparel sets may require distinct HSN codes/rates. Storing `hsn_code` and `gst_rate_bps` **per product** (and snapshotting on `order_items`) keeps RANGOLI compliant regardless of mix.
