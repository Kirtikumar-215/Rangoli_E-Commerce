# RANGOLI — Premium 3D Saree Ecommerce Platform

**Current Phase:** Phase 8 of 8 — Final Deployment Prep & Client Handover Complete  
**Status:** Complete Local Build & Handover Package (`Staging & Production Launch Pending External Credentials, Client Inputs & Media`)

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js 24 LTS** (`>=24.15.0 <25`, pinned via `.nvmrc`, `.node-version`, and `package.json` `engines.node`)
  - *Note:* If your machine runs Node 26 LTS (`v26.x`), all verified packages still work cleanly (with an `EBADENGINE` warning unless switched to Node 24 via `fnm`/`nvm-windows`).
- **npm 11+**

### Environment Variables (Supabase)
Copy `.env.example` to `.env.local` once your authorized Supabase Staging project (`ap-south-1`) is provisioned:
```bash
cp .env.example .env.local
# Populate NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and server-only SUPABASE_SERVICE_ROLE_KEY.
# NEVER commit .env.local!
```
When `.env.local` is absent, the storefront builds cleanly in preview mode and `/account` + `/admin` remain safely closed by default.

### Applying Database Migrations (When Authorized)
```bash
npx supabase link --project-ref <AUTHORIZED_STAGING_PROJECT_REF>
npx supabase db push
```
See `docs/phase-3/DATABASE_MIGRATION_REPORT.md` before running any seed scripts (never run `supabase/seed.sql` in Production).

### Commands

```bash
# 1. Install reproducible pinned dependencies
npm install

# 2. Start local development server
npm run dev

# 3. Verify code quality & production build
npm run lint
npm run typecheck
npm run test
npm run build

# 4. Run end-to-end tests (requires Playwright Chromium browser)
npx playwright install chromium   # one-time
npm run test:e2e

# 5. Validate 3D GLB assets against desktop/mobile budgets
npm run assets:validate

# 6. Check environment readiness (local | staging | production)
npm run env:check

```

---

## Architecture & Phase Documentation

- **Phase 1 & 1.1 Documentation Index:** [docs/README.md](docs/README.md)
- **Phase 1.1 Technical Verification:** [docs/reports/PHASE_1_1_TECHNICAL_VERIFICATION.md](docs/reports/PHASE_1_1_TECHNICAL_VERIFICATION.md)
- **Phase 2 Implementation & Reports:**
  - [Implementation Report](docs/phase-2/IMPLEMENTATION_REPORT.md)
  - [Design System](docs/phase-2/DESIGN_SYSTEM.md)
  - [Component Architecture](docs/phase-2/COMPONENT_ARCHITECTURE.md)
  - [Responsive Test Report](docs/phase-2/RESPONSIVE_TEST_REPORT.md)
  - [Performance Report](docs/phase-2/PERFORMANCE_REPORT.md)
  - [Test Report](docs/phase-2/TEST_REPORT.md)
  - [Known Limitations](docs/phase-2/KNOWN_LIMITATIONS.md)

- **Phase 4 Implementation & Reports:** [docs/phase-4/IMPLEMENTATION_REPORT.md](docs/phase-4/IMPLEMENTATION_REPORT.md)
  - [Catalogue Report](docs/phase-4/CATALOGUE_REPORT.md) | [PDP Report](docs/phase-4/PRODUCT_DETAIL_REPORT.md) | [Cart Report](docs/phase-4/CART_REPORT.md) | [Wishlist Report](docs/phase-4/WISHLIST_REPORT.md)
  - [Supabase Integration](docs/phase-4/SUPABASE_INTEGRATION_REPORT.md) | [3D Integration](docs/phase-4/3D_INTEGRATION_REPORT.md) | [Responsive Audit](docs/phase-4/RESPONSIVE_AUDIT.md) | [Test Report](docs/phase-4/TEST_REPORT.md) | [Known Limitations](docs/phase-4/KNOWN_LIMITATIONS.md)

- **Phase 5 Implementation & Reports:** [docs/phase-5/IMPLEMENTATION_REPORT.md](docs/phase-5/IMPLEMENTATION_REPORT.md)
  - [Checkout Report](docs/phase-5/CHECKOUT_REPORT.md) | [Payment Integration](docs/phase-5/PAYMENT_INTEGRATION_REPORT.md) | [Order Management](docs/phase-5/ORDER_MANAGEMENT_REPORT.md) | [Inventory Lifecycle](docs/phase-5/INVENTORY_LIFECYCLE_REPORT.md)
  - [Security Audit](docs/phase-5/SECURITY_AUDIT.md) | [Test Report](docs/phase-5/TEST_REPORT.md) | [Configuration Guide](docs/phase-5/CONFIGURATION_GUIDE.md) | [Known Limitations](docs/phase-5/KNOWN_LIMITATIONS.md)

- **Phase 6 Implementation & Reports:** [docs/phase-6/IMPLEMENTATION_REPORT.md](docs/phase-6/IMPLEMENTATION_REPORT.md)
  - [Viewer Architecture](docs/phase-6/VIEWER_ARCHITECTURE.md) | [Asset Pipeline](docs/phase-6/ASSET_PIPELINE.md) | [Model Optimization](docs/phase-6/MODEL_OPTIMIZATION_REPORT.md) | [Product Integration](docs/phase-6/PRODUCT_INTEGRATION_REPORT.md)
  - [Performance Report](docs/phase-6/PERFORMANCE_REPORT.md) | [Accessibility Report](docs/phase-6/ACCESSIBILITY_REPORT.md) | [Test Report](docs/phase-6/TEST_REPORT.md) | [Known Limitations](docs/phase-6/KNOWN_LIMITATIONS.md)

- **Phase 7 Audit & Reports:** [docs/phase-7/IMPLEMENTATION_REPORT.md](docs/phase-7/IMPLEMENTATION_REPORT.md)
  - [Full System Audit](docs/phase-7/FULL_SYSTEM_AUDIT.md) | [Security Audit](docs/phase-7/SECURITY_AUDIT.md) | [Customer Journeys](docs/phase-7/CUSTOMER_JOURNEY_REPORT.md) | [Payment Reliability](docs/phase-7/PAYMENT_RELIABILITY_REPORT.md)
  - [Deployment Readiness](docs/phase-7/DEPLOYMENT_READINESS.md) | [Env Checklist](docs/phase-7/ENVIRONMENT_CHECKLIST.md) | [SEO Audit](docs/phase-7/SEO_AUDIT.md) | [Test Report](docs/phase-7/TEST_REPORT.md)

- **Phase 8 Client Handover Package:** [docs/phase-8/FINAL_PROJECT_REPORT.md](docs/phase-8/FINAL_PROJECT_REPORT.md)
  - [Deployment Report](docs/phase-8/DEPLOYMENT_REPORT.md) | [Staging Runbook](docs/phase-8/STAGING_VERIFICATION_REPORT.md) | [Production Launch Checklist](docs/phase-8/PRODUCTION_LAUNCH_CHECKLIST.md) | [Client Input Checklist](docs/phase-8/CLIENT_INPUT_CHECKLIST.md)
  - [Env Setup](docs/phase-8/ENVIRONMENT_SETUP_GUIDE.md) | [DB Ops](docs/phase-8/DATABASE_OPERATIONS_GUIDE.md) | [Admin/Store Ops](docs/phase-8/ADMIN_AND_STORE_OPERATIONS_GUIDE.md) | [Payment Ops](docs/phase-8/PAYMENT_OPERATIONS_GUIDE.md)
  - [Backup & Recovery](docs/phase-8/BACKUP_AND_RECOVERY_GUIDE.md) | [Maintenance](docs/phase-8/MAINTENANCE_GUIDE.md) | [Known Limitations](docs/phase-8/KNOWN_LIMITATIONS.md) | [Final Test Report](docs/phase-8/FINAL_TEST_REPORT.md)

---

## Handover Notice
- No production deployment, live Razorpay activation, or remote cloud mutations were performed.
- Preview `noindex, nofollow` remains active until `PRODUCTION_LAUNCH_CHECKLIST.md` is signed off.
- Complete `CLIENT_INPUT_CHECKLIST.md` and provision authorized Supabase (`ap-south-1`), Vercel (`bom1`), and Razorpay Test Mode (`rzp_test_*`) credentials to run staging verification.
