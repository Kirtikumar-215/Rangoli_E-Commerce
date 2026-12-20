# Authentication Report — RANGOLI (Phase 3)

**Last Updated:** 2026-12-19  
**Stack:** `@supabase/supabase-js@2.120.1`, `@supabase/ssr@0.12.7`, Next.js `16.5.3` `src/proxy.ts`

---

## 1. Implemented Auth Components
- **Browser Client (`src/lib/supabase/browser.ts`):** Uses public anon key only; singleton cached; strictly subject to PostgreSQL RLS.
- **Server Client (`src/lib/supabase/server.ts`):** `import 'server-only'`; request-scoped `createServerClient` using Next.js `cookies()` with `httpOnly: true`, `sameSite: 'lax'`, `secure: process.env.NODE_ENV === 'production'`.
- **Service-Role Client (`src/lib/supabase/service-role.ts`):** `import 'server-only'`; `autoRefreshToken: false`, `persistSession: false`; throws cleanly if server env vars missing; **never** imported in Client Components.
- **Authoritative Server Auth Helpers (`src/lib/supabase/auth.ts`):**
  - `getAuthenticatedContext()` calls **`supabase.auth.getUser()`** (NEVER `getSession()`) and queries `public.user_roles` from PostgreSQL (NEVER reads `user_metadata`).
  - `requireAuth()`, `requireRole(allowed)`, `hasAnyRole()`.
- **Network Boundary (`src/proxy.ts`):** Attaches security headers and refreshes Supabase SSR cookies using `getClaims()` when configured. Redirects unauthenticated deep paths (`/account/*`, `/admin/*`) to `/account?next=...` — **explicitly documented as non-authoritative** (server pages/actions always re-verify via `getUser()` + DB roles + RLS).
- **Auth Callback (`src/app/auth/callback/route.ts`):** PKCE `exchangeCodeForSession(code)` with strict internal relative-path validation on `next` (blocks open-redirect attacks).
- **Server Actions (`src/app/actions/auth.ts`):** `registerAction`, `loginAction`, `logoutAction`, `forgotPasswordAction` (generic response prevents email enumeration), `updateProfileAction` (Zod v4 validated).
- **UI (`src/components/auth/auth-panel.tsx`, `src/app/account/page.tsx`, `src/app/admin/page.tsx`):** Zero fake `localStorage` auth; disables live submission transparently when Supabase env vars are absent.

---

## 2. Cloud Auth Flows Verification Status
- **Local Zod / Trigger / Metadata Injection Tests:** ✅ Tested (PGlite verified `handle_new_user()` assigns strictly `customer` even when `raw_user_meta_data` attempts `"role":"super_admin"`).
- **Live Supabase Cloud Email/Session/Recovery HTTP Flows:** ⏳ **Pending** authorized Supabase project credentials (`.env.local`).
