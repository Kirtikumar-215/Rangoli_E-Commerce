# Security Architecture — RANGOLI

**Phase:** 1 of 8  
**Last Updated:** 2026-12-19 (Revised in Phase 1.1 Technical Verification)  
**Standards:** OWASP ASVS / Top 10, Supabase RLS Best Practices, Razorpay Security Guidelines, India DPDP Act 2023

---

## 1. Security Architecture Flow (Auth, RBAC, RLS, Webhooks)

```mermaid
flowchart TB
  Req["Incoming HTTP Request"] --> Proxy["Next.js 16 proxy.ts"]
  Proxy --> Refresh["@supabase/ssr Session Cookie Refresh"]
  Refresh --> RouteType{"Route Scope?"}

  RouteType -->|"Public Storefront"| PubRSC["Server Component (Anon Key)"]
  PubRSC --> PubRLS["RLS: active products, categories, collections, approved reviews only"]

  RouteType -->|"Customer Account / Cart / Checkout"| AuthCheck{"Verified JWT? (getClaims for reads, getUser for mutations)"}
  AuthCheck -->|"No"| Login["Redirect /login or Guest Flow"]
  AuthCheck -->|"Yes"| CustRLS["RLS: auth.uid() = user_id (Orders, Addresses, Cart, Wishlist)"]

  RouteType -->|"Admin (/admin & /api/admin/*)"| AdminCheck{"Verified getUser() + MFA + RBAC Role Check"}
  AdminCheck -->|"Denied"| Deny["401 / 403 + Audit Log"]
  AdminCheck -->|"Authorized"| RoleCheck{"Role Permission Matrix (super_admin, store_manager, catalog_manager, support_agent)"}
  RoleCheck -->|"Permitted"| ScopedOp["Server Action / Route Handler (Zod Validated + Audit Log)"]
  ScopedOp --> DB["PostgreSQL RLS / Controlled Privileged RPC"]

  RouteType -->|"Webhook (/api/webhooks/razorpay)"| SigCheck{"Raw-Body HMAC-SHA256 timingSafeEqual?"}
  SigCheck -->|"Invalid"| Reject["400 Reject + Alert"]
  SigCheck -->|"Valid"| ServiceClient["Server-Only Service Role (Idempotent Ledger RPC)"]
  ServiceClient --> DB

  note["Service Role Key NEVER enters browser bundle or Client Components"]
  ServiceClient -.-> note
```

*(Standalone source: [diagrams/auth-rls-flow.mmd](diagrams/auth-rls-flow.mmd))*

---

## 2. Authentication & Session Security

- **Provider:** Supabase Auth via `@supabase/ssr` using **`HttpOnly`, `Secure`, `SameSite=Lax`** cookies (no JWTs in `localStorage`).
- **Verification Discipline (Next.js 16):**
  - Use `supabase.auth.getClaims()` (local cryptographic JWT validation) inside `proxy.ts` and read-only Server Components to prevent excessive Auth-server round-trips. **Phase 3 Verification Note:** `getClaims()` performs zero-network local verification when Supabase Auth uses **asymmetric signing keys (RS256/ES256 JWKS)**; on legacy HS256 shared secrets it may still call the Auth server — confirm signing key mode when provisioning Supabase in Phase 3.
  - Use **`supabase.auth.getUser()`** (authoritative remote check) before **every** sensitive mutation: checkout creation, address update, profile change, review submit, account deletion, and **all `/admin` routes/APIs**.
  - **Never** trust `getSession()` on the server for authorization decisions.
- **Password & Abuse Protection:** Minimum strong password policy, rate-limiting on login/signup/reset/OTP endpoints, optional CAPTCHA (Turnstile — user-facing, never bypassed) if bot abuse appears.
- **Guest Sessions:** Guest cart tokens are CSPRNG 256-bit values; **only their SHA-256 hash** is stored in `carts.guest_token_hash` inside an `HttpOnly` cookie.

---

## 3. Authorization & Admin Access (RBAC + Defense in Depth)

### 3.1 Role Permission Matrix

| Capability | `customer` | `support_agent` | `catalog_manager` | `store_manager` | `super_admin` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Browse active catalogue & 3D | ✅ | ✅ | ✅ | ✅ | ✅ |
| Manage own cart / wishlist / addresses | ✅ | ✅ | ✅ | ✅ | ✅ |
| View own orders & invoices | ✅ | — | — | — | ✅ |
| Read customer orders (support view) | — | ✅ | — | Branch/All | ✅ |
| Update fulfillment / tracking status | — | — | — | ✅ | ✅ |
| Create/edit products, categories, 3D assets | — | — | ✅ | — | ✅ |
| Record offline store sale & inward stock | — | — | — | ✅ (scoped) | ✅ |
| Approve stock cycle-count adjustments | — | — | — | Threshold | ✅ |
| Issue Razorpay refunds | — | — | — | — | ✅ |
| Manage coupons & promotions | — | — | Read | — | ✅ |
| Moderate reviews & store appointments | — | ✅ | — | ✅ | ✅ |
| View audit logs & webhook logs | — | — | — | — | ✅ |
| Grant/revoke roles & change settings | — | — | — | — | ✅ |

### 3.2 Admin Hardening Rules
- **Mandatory MFA (TOTP)** via Supabase Auth (`aal2` check enforced server-side) for `super_admin`, `store_manager`, and `catalog_manager` (`[RECOMMENDATION]`).
- **Four-Layer Check** on every admin action:
  1. `proxy.ts` blocks unauthenticated requests to `/admin/*`.
  2. Server Component / Route Handler calls `getUser()` + verifies `aal2` + checks `user_roles` in DB.
  3. PostgreSQL RLS enforces the same role function independently (even if app logic has a bug).
  4. Privileged mutation writes an immutable `audit_logs` record.
- **No `user_metadata` Roles:** Roles live strictly in DB table `user_roles` (or verified signed app claims synced from DB), **never** user-editable `user_metadata`. Only `super_admin` (with `aal2` MFA) or service-role bootstrap scripts may mutate `user_roles`.
- **`SECURITY DEFINER` RPC Hardening:** Every privileged PostgreSQL function (`create_order_with_reservation`, `finalize_verified_payment`, `record_stock_movement`, `is_admin`, etc.) **must** declare `SET search_path = public, pg_temp;`, `REVOKE EXECUTE ON FUNCTION ... FROM PUBLIC;`, and explicitly `GRANT EXECUTE` only to the minimal required role (`service_role` or `authenticated` with internal `auth.uid()` / role checks).

---

## 4. Supabase Row Level Security (RLS) Strategy

> **Golden Rule:** Enable `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` on **100% of tables in `public`** — default-deny when no policy matches.

### 4.1 RLS Performance Pattern
Always wrap helper calls in scalar subqueries so Postgres evaluates them **once per query**, not per row:
```sql
USING ((SELECT auth.uid()) = user_id)
```
Index every column referenced in RLS predicates (`user_id`, `store_location_id`, etc. — listed in [DATABASE_DESIGN.md §4](DATABASE_DESIGN.md)).

### 4.2 Policy Matrix Summary

| Table Group | `anon` (Public) | `authenticated` (Customer) | Staff / Admin Roles |
| :--- | :--- | :--- | :--- |
| `products`, `categories`, `collections`, `product_collections`, `product_images` | `SELECT` active/published only | `SELECT` active/published only | Role-scoped CRUD |
| `product_variants` | `SELECT` active **via public view excluding `cost_paise`** | Same | Role-scoped CRUD |
| `store_locations` | `SELECT` active public fields only | Same | `super_admin` CRUD |
| `inventory` | `SELECT` only via **bucketed RPC/view** (`in_stock`/`low_stock`/`out_of_stock` — optional exact count hiding) | Same | `store_manager`/`super_admin` via RPC |
| `reviews` | `SELECT` `status = 'approved'` only | `SELECT` approved + own; `INSERT` own | Moderation update |
| `users`, `addresses`, `wishlists`, `wishlist_items`, `carts`, `cart_items` | **DENY** (guest cart via server route using hashed cookie) | Own rows only (`auth.uid() = user_id`) | Strictly scoped read for support |
| `orders`, `order_items`, `payments`, `shipment_events` | **DENY** | `SELECT` own orders only; **NO direct INSERT/UPDATE** (RPC/server only) | Role-scoped read; RPC writes |
| `coupons` | **DENY** raw table dump (validate code via RPC) | Validate code via RPC only | `super_admin` CRUD |
| `stock_movements`, `audit_logs`, `webhook_events`, `notifications` | **DENY** | **DENY** | `SELECT` authorized staff only; **append-only via RPC/service role** |
| `roles`, `user_roles`, `invoice_sequences` | **DENY** | **DENY** (read own roles via RPC) | `super_admin` only |

---

## 5. Input Validation & API Security

- **Zod v4 Validation** on **every** Server Action, Route Handler, and query parameter set (strict length, format, enum, positive integer bounds, Indian PIN/phone regex).
- **Allow-List Projections:** Never return `SELECT *` to clients on tables containing internal notes, `cost_paise`, guest emails, or webhook payloads.
- **SQL Injection Prevention:** Parameterized queries via Supabase client / typed PostgreSQL RPCs; zero raw string concatenation.
- **XSS Prevention:** React auto-escaping; disallow `dangerouslySetInnerHTML` for user/review/product content; sanitize Markdown/rich copy if CMS added.
- **CSRF Protection:** `SameSite=Lax` cookies, Next.js Server Action Origin checks, explicit Origin verification on custom state-changing Route Handlers (excluding Razorpay webhook which uses HMAC).
- **Rate Limiting (`[RECOMMENDATION]`):** Protect `/api/checkout/*`, `/api/payments/*`, `/api/reviews`, `/api/appointments`, `/api/search`, and auth endpoints via Upstash Redis / Vercel Firewall WAF rules.
- **File Upload Security (Admin & Media):** Validate MIME type + magic bytes + file size cap (`≤ 10 MB` images, `≤ 8 MB` desktop GLB / `≤ 3.5 MB` mobile GLB); store in separate buckets with randomized/versioned keys; reject SVG uploads from untrusted sources (or sanitize).

---

## 6. Payment & Webhook Security (Razorpay)

1. **Zero Client Amount Trust:** `amount_paise` sent to `razorpay.orders.create()` is always computed server-side from authoritative DB prices, coupon rules, shipping, and GST.
2. **Checkout Callback Signature Verification:**
   ```text
   expected = HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)
   // Guard: received must match /^[0-9a-f]{64}$/i and buffers must have equal byteLength (timingSafeEqual throws RangeError otherwise!)
   compare using crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(received, 'hex'))
   ```
3. **Webhook Raw-Body Verification:**
   - Read exact raw body bytes (`await request.text()` or `arrayBuffer()` in Next.js Route Handler — **never** re-serialize `JSON.stringify(await request.json())`).
   - Verify `X-Razorpay-Signature` with **`RAZORPAY_WEBHOOK_SECRET`** (separate secret from API Key Secret!) after hex-format/length check using `crypto.timingSafeEqual()`.
   - Return `400` immediately on missing/invalid signature and log alert (do not echo secret details).
4. **Amount & Currency Cross-Check:** Confirm webhook `entity.amount === payment.amount_paise`, `entity.currency === 'INR'`, and `entity.order_id === payment.provider_order_id` before marking paid.
5. **Idempotency & Replay Safety:** Deduplicate every webhook using unique `x-razorpay-event-id` header in `webhook_events` with explicit claim state (`received` → `processing` → `processed` / `failed`, so transient DB timeouts remain safely retryable while `processed` rows are instant `200 OK` no-ops!). Enforce state machine transitions in PostgreSQL so out-of-order events (`payment.authorized` arriving after `payment.captured`) never regress order state.
6. **Zero Card/UPI Storage:** PCI-DSS SAQ-A posture — no card numbers, CVVs, or UPI PINs ever touch RANGOLI servers or logs.

---

## 7. Secrets Management & Environment Separation

| Secret / Env Var | Exposure | Environment Separation |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public (safe only because RLS is enforced!) | Separate Dev / Staging / Prod Supabase projects |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Public (`rzp_test_*` in dev/staging, `rzp_live_*` in prod only) | Strict separation |
| `SUPABASE_SERVICE_ROLE_KEY` | **SERVER ONLY** (imported strictly in `server-only` module; bypasses RLS!) | Rotate immediately if leaked |
| `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | **SERVER ONLY** | Distinct secret per environment |
| `RESEND_API_KEY`, `CRON_SECRET`, future Courier/SMS keys | **SERVER ONLY** | Managed via Vercel Encrypted Env Vars |

- Commit **only** `.env.example` with empty placeholder keys; add `.env*` (except `.env.example`) to `.gitignore`.
- Enable secret scanning in GitHub / CI (e.g., Gitleaks).
- Use `import 'server-only';` in `src/lib/supabase/service-role.ts` and `src/lib/integrations/razorpay.ts` so Next.js fails the build if accidentally imported into a Client Component.

---

## 8. HTTP Security Headers (`next.config` / `proxy.ts`)

- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY` (or `frame-ancestors 'none'` in CSP)
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- **Content-Security-Policy (CSP):** Set explicit directives — `default-src 'self'`, `script-src 'self' https://checkout.razorpay.com 'wasm-unsafe-eval'` (narrower than `'unsafe-eval'`, strictly for Draco/KTX2 WASM decoders; tighten to nonces in staging), `frame-src https://api.razorpay.com https://checkout.razorpay.com`, `connect-src 'self' https://<project>.supabase.co https://api.razorpay.com https://lumberjack.razorpay.com`, `img-src 'self' data: blob: https://<project>.supabase.co`, `font-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`. Validate thoroughly in `Report-Only` mode during Phase 7 before enforcing.

---

## 9. Customer Data Protection (India DPDP Act 2023 Compliance)

- **Notice & Explicit Consent:** Plain-language privacy notice + unchecked opt-in consent checkboxes for marketing/newsletter and explicit acceptance during account/checkout. Store `privacy_consent_at` and policy version.
- **Data Minimization:** Collect only data necessary to fulfill saree orders, GST invoicing, and store appointments. Never require PAN/Aadhaar unless legally mandated for specific high-value tax threshold transactions (verify threshold rules with client CA!).
- **Erasure & Portability:** Provide account controls to export personal data summary and request deletion/anonymization (anonymizing name/phone/address on profile while retaining legally mandated statutory GST tax invoices for the prescribed retention period).
- **Grievance Officer & Breach Response:** Display client-provided Grievance Officer contact details (per Indian Consumer Protection E-Commerce Rules). Maintain documented breach escalation SOP to notify affected users and the Data Protection Board of India (DPBI) as legally required.
- **Logging Hygiene:** Mask emails/phones in application logs; never log request bodies containing addresses, auth cookies, or payment tokens.
