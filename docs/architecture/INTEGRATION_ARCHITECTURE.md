# Integration Architecture — RANGOLI

**Phase:** 1 of 8  
**Last Updated:** 2026-12-19 (Revised in Phase 1.1 Technical Verification)

---

## 1. Integration Overview & Adapter Principle

Every external integration sits behind a **typed server-side adapter** inside `src/lib/integrations/` so third-party outages, vendor changes, or unconfirmed client decisions (courier, SMS, POS) never lock or break core commerce logic.

| Integration | Provider | Status | Pattern | Fallback if Down / Unconfirmed |
| :--- | :--- | :--- | :--- | :--- |
| **Database, Auth, Storage** | Supabase (`ap-south-1`) | `[RECOMMENDATION]` | `@supabase/supabase-js` + `@supabase/ssr` | Managed HA + PITR backups |
| **Payments** | Razorpay (INR) | `[CONFIRMED]` direction / `[PENDING CLIENT INPUT]` KYC | Server SDK + Checkout JS + Raw HMAC Webhook | Retry payment UI; async webhook catches delayed UPI confirmations |
| **Transactional Email** | Resend (or AWS SES) | `[RECOMMENDATION]` / `[PENDING CLIENT INPUT]` domain | `EmailProvider` adapter + `notifications` queue | Persist pending row; cron retries without failing order |
| **Shipping / Courier** | Shiprocket / Delhivery / BlueDart | `[PENDING CLIENT INPUT]` | `ShippingProvider` adapter | Manual AWB/tracking entry in Admin + static PIN zone table |
| **SMS / WhatsApp** | MSG91 / Gupshup / Meta Cloud | `[PENDING CLIENT INPUT]` (TRAI DLT req. for SMS in India) | `SmsProvider` adapter (feature-flagged off) | Email notifications remain authoritative |
| **Physical Store POS** | **Unconfirmed — DO NOT ASSUME** | `[PENDING CLIENT INPUT]` | `PosSyncAdapter` contract only | Admin "Walk-In Sale" UI + bulk CSV reconciliation |
| **Analytics & Monitoring** | Vercel Analytics + Sentry (opt.) | `[RECOMMENDATION]` | Consent-aware events, zero PII | Server structured logs |
| **CDN / Hosting** | Vercel (`bom1` Mumbai) | `[RECOMMENDATION]` | App Router + Edge CDN + Vercel Cron | N/A |

---

## 2. Checkout & Razorpay Payment Sequence

```mermaid
sequenceDiagram
  autonumber
  actor Customer
  participant UI as Next.js Checkout UI
  participant API as Checkout API (Server)
  participant DB as Supabase PostgreSQL
  participant RZP as Razorpay API
  participant WH as Webhook Handler (/api/webhooks/razorpay)
  participant Email as Email Service

  Customer->>UI: Submit Checkout (Address, Coupon, Idempotency Key)
  UI->>API: POST /api/checkout/create-order
  API->>API: Validate inputs (Zod) & authenticate user / guest session
  API->>DB: RPC create_order_with_reservation() [atomic tx, FOR UPDATE]
  Note over DB: Recompute prices, coupon, GST (paise). Reserve stock (TTL 15m).
  DB-->>API: order_id, total_paise, reserved_until
  API->>RZP: orders.create({ amount: total_paise, currency: "INR", receipt })
  RZP-->>API: razorpay_order_id
  API->>DB: Insert payments row (status: created, provider_order_id)
  API-->>UI: Return { order_id, razorpay_order_id, amount_paise, key_id }

  Customer->>RZP: Complete UPI / Card / Netbanking in Razorpay Modal
  alt Client receives checkout callback
    RZP-->>UI: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
    UI->>API: POST /api/payments/verify
    API->>API: Verify HMAC-SHA256 using timingSafeEqual()
    API->>DB: RPC finalize_verified_payment() [idempotent]
    Note over DB: payments -> captured/verified, orders -> paid, reservation -> SALE_ONLINE
    API-->>UI: Verified Order Confirmation
  end

  par Authoritative Async Webhook (always runs / reconciles dropped tabs)
    RZP->>WH: POST webhook (raw body + X-Razorpay-Signature)
    WH->>WH: Verify raw-body HMAC-SHA256 (timingSafeEqual)
    WH->>DB: Insert webhook_events (UNIQUE event_id - dedupe)
    alt Event is new & order.paid / payment.captured
      WH->>DB: RPC finalize_verified_payment() [idempotent]
      WH->>Email: Queue Order Confirmation + Invoice
    else Event is payment.failed
      WH->>DB: Mark payment attempt failed; keep reservation active until expires_at retry window ends
    end
    WH-->>RZP: HTTP 200 OK
  end

  Note over DB: Scheduled cron releases expired reservations (>15m) back to available stock
```

*(Standalone source: [diagrams/checkout-payment-flow.mmd](diagrams/checkout-payment-flow.mmd))*

### Razorpay Key Lifecycle & Payment Reconciliation Matrix
- **Webhook Events Subscribed:** `order.paid`, `payment.authorized`, `payment.captured`, `payment.failed`, `refund.created`, `refund.processed`, `refund.failed`.
- **Auto-Capture:** Recommend configuring automatic payment capture in Razorpay dashboard so `payment.captured` follows authorization reliably (confirm with client finance team).
- **Daily Settlement Reconciliation:** Admin exports RANGOLI `payments` & `refunds` CSV and reconciles against Razorpay Settlement reports by `provider_payment_id`, `amount_paise`, and `refunded_paise`.
- **Reservation Expiry Cron:** `/api/cron/release-reservations` (authenticated via `CRON_SECRET`) runs every 5 minutes, calls Razorpay `orders.fetchPayments(provider_order_id)` **before** releasing any hold near expiry (so a slow UPI payment completed at minute 14 isn't falsely released!).

| Scenario | System Handling | Ledger / Order Outcome |
| :--- | :--- | :--- |
| Callback OK + Webhook OK | Both call idempotent `finalize_verified_payment()` | Exactly 1 `paid` transition, 1 `SALE_ONLINE` movement, 1 email |
| Dropped tab (Callback lost) + Webhook OK | Webhook reconciles asynchronously | Order moves to `paid`, email sent, customer sees confirmed order in Account |
| Single `payment.failed` inside 15-min window | Record attempt failure in `payments`; **keep reservation held** until `expires_at` | Customer can immediately retry UPI/Card without losing unique saree |
| Late UPI capture after 15-min expiry | Cron queries Razorpay before release; if already captured, runs `finalize_verified_payment()`; if released & stock gone, flags **`MANUAL_REFUND_REQUIRED`** alert | Zero silent charge without order or refund |
| Duplicate / retried webhook | `webhook_events` (`x-razorpay-event-id` UNIQUE): `processed` → instant `200 OK`; `failed` → safely re-claimed | Zero double deduction or double refund |
| Amount / currency mismatch | Rejected before state change, high-severity alert logged | Order stays `pending_payment` pending manual finance review |
| Partial / full refund | Only `super_admin` (`aal2` MFA) initiates via Razorpay Refund API; tracked in `refunds` table | `refunded_paise <= amount_paise` strictly enforced |

---

## 3. Physical-Store Inventory Integration Strategy

```mermaid
flowchart LR
  subgraph Triggers["Stock Change Sources"]
    OnlineReserve["Online Checkout Hold"]
    OnlinePaid["Verified Online Sale"]
    OnlineCancel["Expired Hold / Cancel"]
    OfflineSale["Walk-in Physical Store Sale (Admin Entry / CSV)"]
    Inward["Weaver / Supplier Inward (GRN)"]
    Transfer["Warehouse <-> Store Transfer"]
    ReturnItem["Inspected Return (Online / Offline)"]
    CycleCount["Physical Stock Audit / Adjustment"]
    FuturePOS["Future POS Adapter (Not Assumed in v1)"]
  end

  subgraph Guard["PostgreSQL Atomic Transaction Layer"]
    RPC["Stock Ledger RPC (SELECT ... FOR UPDATE)"]
    Check["Invariant Checks: on_hand >= 0, reserved >= 0, available >= 0"]
  end

  subgraph Data["Source of Truth Tables"]
    Inv["inventory (variant_id x store_location_id)"]
    Ledger["stock_movements (Append-Only Immutable Ledger)"]
    Audit["audit_logs (Actor, Reason, Ref, Timestamp)"]
  end

  subgraph Consumers["Downstream Views"]
    PDP["Storefront PDP (Online + In-Store Badge)"]
    AdminAlert["Admin Low-Stock Alerts & CSV Export"]
  end

  OnlineReserve --> RPC
  OnlinePaid --> RPC
  OnlineCancel --> RPC
  OfflineSale --> RPC
  Inward --> RPC
  Transfer --> RPC
  ReturnItem --> RPC
  CycleCount --> RPC
  FuturePOS -.->|"Pluggable adapter"| RPC

  RPC --> Check
  Check --> Inv
  Check --> Ledger
  Check --> Audit
  Inv --> PDP
  Ledger --> AdminAlert
  Inv --> AdminAlert
```

*(Standalone source: [diagrams/inventory-sync-flow.mmd](diagrams/inventory-sync-flow.mmd))*

### Three Tiered Omnichannel Options (Decide After Client Discovery `Q-12`)
1. **Option A — v1 Default (No POS API):** Physical store staff use RANGOLI `/admin` tablet view ("Quick Walk-In Sale") to log offline bills (`external_bill_ref` + SKU qty), plus end-of-day CSV reconciliation. Zero external integration dependency.
2. **Option B — Semi-Automated File Bridge:** If client uses Tally / Vyapar / Marg / Zoho Books with scheduled CSV exports, upload/parse daily diff file in Admin with preview approval before writing `stock_movements`.
3. **Option C — Future Real-Time POS Adapter:** If client has an API-capable cloud POS (e.g., Ginesys, Logic ERP, custom), implement `PosSyncAdapter` in post-v1 sprint using idempotent webhook/polling mapped by `sku` + `external_bill_ref`.

---

## 4. Supabase Storage Bucket Topology

| Bucket | Visibility | Purpose | Upload Policy |
| :--- | :--- | :--- | :--- |
| `catalog-media` | Public Read (CDN cached) | Genuine verified saree photos (AVIF/WebP/JPEG responsive sets) & category/collection banners | `catalog_manager` / `super_admin` only |
| `catalog-3d` | Public Read (CDN cached) | Optimized `.glb` files (desktop + mobile LOD) & 2D fallback posters | `catalog_manager` / `super_admin` only; strict size cap |
| `invoices` | **Private** | Generated GST tax invoice PDFs (`orders/{order_id}/{invoice_no}.pdf`) | Server service role write; time-limited signed URL download strictly for owning customer / admin |
| `admin-imports` | **Private** | Temporary CSV stock reconciliation files | `store_manager` / `super_admin` only; auto-purge after retention window |

---

## 5. Notification & Shipping Adapter Contracts (Logical)

- **`EmailProvider`:** `sendTransactional({ template, to, locale, variables, idempotencyKey }) -> { providerMessageId }`. Requires client domain DNS setup (SPF, DKIM, DMARC) to avoid spam folders in Gmail/Outlook India.
- **`ShippingProvider`:**
  - `checkServiceability(pincode) -> { serviceable, codAvailable, estimatedDaysMin, estimatedDaysMax }`
  - `createShipment(order) -> { courierName, awbNumber, labelUrl }`
  - `trackShipment(awbNumber) -> ShipmentEvent[]`
  - Launch works cleanly with manual Admin AWB entry + JSON PIN-code serviceability fallback until courier is confirmed.
- **Self-Hosted WebGL Decoders:** Host Draco (`draco_decoder.wasm`) and Basis/KTX2 (`basis_transcoder.wasm`) locally under `public/decoders/` instead of external CDNs to avoid third-party outages, CSP friction, and extra TLS handshakes.
