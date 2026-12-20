# RANGOLI — Phase 5 Checkout Report

## Implemented Checkout Flow (`/checkout`)
- **Modes:** Supports both `Guest` and `Account` checkout (`mode: 'guest' | 'authenticated'`). Authenticated mode requires verified server session (`getUser()`).
- **Contact Details:** Email validation + 10-digit Indian mobile validation (`^(?:\+91)?[6-9]\d{9}$`).
- **Fulfillment Options:** `Delivery` (`shipping`) and `Store Pickup` (`store_pickup`) — both explicitly note pending client address/hours/fee policies.
- **Address Handling:** Full Indian state/UT dropdown (`INDIAN_STATES`), street/area/landmark/city/6-digit PIN (`^[1-9]\d{5}$`), optional recipient phone, and toggleable separate **Billing Address** (validated strictly when unchecked).
- **Coupon Application:** Calls `POST /api/checkout/preview` to evaluate codes server-side against `public.coupons` when Supabase is configured; truthfully states `"Coupon validation requires live Supabase database configuration (pending Q-15)"` in offline preview mode.
- **Shipping, Tax & COD Honesty:**
  - `calculateShippingQuote()` returns `status: 'pending_client_config'`, `shippingPaise: 0`, `codAvailable: false`.
  - `calculateTaxQuote()` returns `status: 'pending_client_config'`, `taxPaise: 0` unless `RANGOLI_TAX_ENABLED=true`, seller GSTIN/state, AND CA-verified `gst_rate_bps` are supplied.
  - Zero fabricated fees, GST rates, or COD claims.
- **Terms Gate:** Explicit acknowledgement checkbox required before validation/submission (`termsAccepted: z.literal(true)`).
- **Duplicate Submission Guard:** Lazily generated stable `idempotencyKey` per checkout attempt (`UNIQUE` constraint on `orders.idempotency_key`).
- **Order Summary:** Displays server-revalidated cart line items, unit prices, adjustment/blocked warnings, and INR base total (`data-testid="checkout-total"`). Out-of-stock items disable checkout submission.
