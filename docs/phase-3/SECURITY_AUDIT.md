# Security Audit — RANGOLI (Phase 3)

**Last Updated:** 2026-12-19

---

## 1. Security Controls Implemented & Verified

| Control | Implementation | Verification |
| :--- | :--- | :--- |
| **Environment Validation** | `src/lib/env.ts` (Zod v4) + `.env.example` (zero secrets committed) | Unit tested |
| **Service-Role Isolation** | `import 'server-only'` in `src/lib/supabase/service-role.ts`, `server.ts`, `auth.ts`, `services/*` | Verified by `next build` client-boundary check |
| **Cookie Security** | `@supabase/ssr` sets `httpOnly: true`, `sameSite: 'lax'`, `secure: production` | Code-reviewed |
| **Server Auth Verification** | `getAuthenticatedContext()` calls `supabase.auth.getUser()` (never `getSession()`); `proxy.ts` uses `getClaims()` strictly for cookie refresh & coarse redirects | Code-reviewed |
| **Open-Redirect Protection** | `/auth/callback` rejects non-relative or `//` `next` params | Code-reviewed |
| **Email Enumeration Protection** | `forgotPasswordAction()` returns identical generic confirmation regardless of account existence | Code-reviewed |
| **Metadata Role Injection Blocked** | `handle_new_user()` strictly inserts `'customer'`; ignores `raw_user_meta_data.role` | ✅ Verified in PGlite |
| **IDOR & RLS Isolation** | RLS enabled on 32/32 tables; `(SELECT auth.uid())` owner checks; `store_staff` location scoping | ✅ Verified in PGlite |
| **`SECURITY DEFINER` Hardening** | Every privileged RPC pins `SET search_path = public, pg_temp;`, revokes `PUBLIC`, grants minimal role | ✅ Verified in PGlite |
| **Ledger & Audit Immutability** | `REVOKE UPDATE, DELETE` + `prevent_row_mutation()` trigger on `stock_movements` & `audit_logs` | ✅ Verified in PGlite |
| **Cost Price Protection** | Base `product_variants` revoked from `anon`; staff-only RLS; storefront uses `product_variants_public` view | ✅ Verified in PGlite |
| **Upload Hardening** | Strict MIME allow-lists, byte caps, `buildSafeStoragePath()` traversal protection, private bucket `private-admin-assets` | ✅ Unit + PGlite RLS verified |
| **Input Validation** | Zod v4 schemas across auth, catalog, inventory, and storage layers | ✅ Unit tested |
| **Dependency Vulnerabilities** | `npm audit --audit-level=high` | Verified (0 vulnerabilities) |

---

## 2. Transitive Peer Notices (Non-Blocking)
`npm install` emitted peer notices from 3 transitive plugins inside `eslint-config-next@16.5.3` (`eslint-plugin-import@2.32.0`, `eslint-plugin-jsx-a11y@6.10.2`, `eslint-plugin-react@7.37.5`) declaring `peer eslint <= 9` while `eslint@10.17.0` is installed. Both `eslint .` and `next build` pass cleanly with **0 errors and 0 warnings**. Monitor upstream plugin updates in future maintenance cycles.

---

## 3. Remaining Security Work (Later Phases)
- Enforce **TOTP MFA (`aal2`)** for `admin` & `super_admin` on Supabase Cloud (Phase 6).
- Wire **Razorpay HMAC-SHA256** checkout & raw-body webhook signature verification with `crypto.timingSafeEqual` (Phase 5).
- Enforce **CSP** header (`Report-Only` → enforce) against staging domain once Supabase/Razorpay origins are provisioned (Phase 7).
- Add rate limiting (Upstash / Vercel Firewall WAF) on auth, search, checkout & appointments (Phase 5/7).
- Verify asymmetric JWT signing key mode (`RS256`/`ES256` JWKS) on provisioned Supabase Cloud project so `getClaims()` stays zero-network.
