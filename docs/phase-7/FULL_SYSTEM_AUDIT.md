# RANGOLI — Phase 7 Full System Audit & Findings Register

| ID | Severity | Area | Finding / Evidence | Affected Files | Status |
| --- | :---: | --- | --- | --- | --- |
| `F-01` | **HIGH** | Catalogue | `/collections/[slug]` accepted `sort` in `searchParams` but dropped it (plus 6 filter params) before calling `queryCatalogue()` | `src/app/(store)/collections/[slug]/page.tsx` | **FIXED** + Regression Tested |
| `F-02` | **HIGH** | Security | Public mutating API routes lacked rate limiting | `src/lib/security/rate-limit.ts`, `create-order`, `verify`, `cancel` | **FIXED** (in-memory baseline; Redis/WAF for prod scale) |
| `F-03` | **MEDIUM** | Security | `auth/callback` checked `//` but not `/\` or CR/LF | `src/app/auth/callback/route.ts` | **FIXED** |
| `F-04` | **MEDIUM** | Security | `HSTS` and `COOP` headers not explicitly configured | `next.config.ts` | **FIXED** |
| `F-05` | **MEDIUM** | SEO | Missing explicit `alternates.canonical` metadata | `layout.tsx`, `shop`, `collections/[slug]`, `product/[slug]` | **FIXED** |
| `F-06` | **LOW** | Ops | No `/api/health` readiness endpoint for uptime checks | `src/app/api/health/route.ts` | **FIXED** |
| `F-07` | **LOW** | Copy | Stale `"Phase 6"` text in `admin/page.tsx` and footer/banner | `admin/page.tsx`, `site.ts`, `footer.tsx` | **FIXED** |
| `F-08` | **BLOCKER (External)** | Cloud | `.env`/`.env.local` absent; Supabase & Razorpay Test Mode not linked | Environment | **OPEN (External Input)** |
| `F-09` | **BLOCKER (External)** | Business/Legal | GSTIN, HSN verification, shipping fees, COD, return policy, store details pending | `Q-01`–`Q-17` | **OPEN (Client Input)** |
| `F-10` | **BLOCKER (External)** | Media/3D | Temporary AI preview images in `public/images/`; `0` Blender `.glb` files in `public/models/` | `public/images/`, `public/models/` | **OPEN (Client Assets)** |
| `F-11` | **INFO** | Runtime | Dev workstation runs Node `v26.12.1` (target pin is Node `24 LTS`) causing harmless `localStorage` SSR warning | Local env | **DOCUMENTED** |
| `F-12` | **INFO** | Tooling | Workspace is not initialized as a Git repo | Repo root | **DOCUMENTED** |
