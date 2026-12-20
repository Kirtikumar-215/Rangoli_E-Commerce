# RANGOLI — Phase 5 Known Limitations & Blockers

## 1. External Credentials Pending
- **Supabase Cloud (`Q-15`):** No `.env.local` or staging `ap-south-1` credentials exist locally. Live DB checkout creation, coupon reads, order history, and invoice download cannot be tested against a cloud instance yet.
- **Razorpay Test Mode:** No `rzp_test_*` API keys or webhook secret are configured. Endpoints fail closed (`503 CONFIG_REQUIRED`) by design; no live Razorpay SDK modal or real webhook delivery was executed.

## 2. Client Business & Compliance Decisions Pending (`Q-01`–`Q-17`)
- **GST / Tax Rules:** Seller legal name, GSTIN, state code, CA-verified HSN codes, and GST rates per product remain pending. Tax calculation explicitly reports `pending_client_config` (`₹0`).
- **Shipping & COD:** Courier partner, flat/slab shipping fees, free-shipping threshold, dispatch SLA, and COD eligibility remain unconfirmed. Shipping explicitly reports `pending_client_config` (`₹0`, `codAvailable: false`).
- **Store Pickup:** Flagship store address and opening hours remain unfabricated placeholders.
- **Return & Cancellation Policy:** Exact return window days and non-returnable categories require legal approval.
- **Transactional Email:** `notifications` rows are queued in PostgreSQL; Resend/SES provider wiring follows domain DNS verification (SPF/DKIM/DMARC).

## 3. Invoice PDF & Guest Order Lookup
- `/account/orders/[id]/invoice` provides a printable HTML proforma/tax invoice foundation; server-side PDF rendering into private Supabase Storage bucket follows cloud linking.
- Authenticated customer order history is complete; signed-token guest order lookup emails follow transactional email provider activation.

## 4. Bugs Caught & Fixed During Phase 5 Verification
- Fixed React 19 ESLint `react-hooks/purity` (`Date.now`/`Math.random` in `useRef` initializer) and `react-hooks/set-state-in-effect` inside `checkout-client.tsx`.
- Fixed 3 test-harness details in `phase5-db-lifecycle.test.ts` (stripped `pgcrypto`, added Supabase role grants, inserted product as `draft` → variant + verified image → `active` to respect Phase 3 publish-gate trigger!).
- Fixed `32px` horizontal overflow at `360px` on `/checkout` caught by Playwright by shortening submit label to `Validate Checkout Details` (`whitespace-normal`) and adding `min-w-0` on coupon input.
- Replaced plain `<a>` with Next.js `<Link>` in `src/app/account/page.tsx`.
