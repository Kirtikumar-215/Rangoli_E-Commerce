# RANGOLI — Final Known Limitations & External Blockers

1. **No Live Cloud Deployment Yet:** Workspace is not a Git repository; `vercel` and `supabase` CLIs and cloud credentials are absent locally. Staging & production deployments remain explicitly **BLOCKED** pending authorization and credentials.
2. **No Live Razorpay Verification:** No `rzp_test_*` or `rzp_live_*` keys exist locally; live test-card checkout modal and real webhook deliveries have **not** been executed.
3. **Client Business/Legal Inputs Pending (`Q-01`–`Q-17`):** Legal name, GSTIN, state code, CA-verified HSN/GST rates, shipping fees, COD eligibility, return policy, Grievance Officer, physical store address/hours/phone, and social handles remain unfabricated placeholders.
4. **Temporary Media & Missing Blender/GLBs:** `public/images/` contains temporary generated editorial previews (13 unique images); Blender is not installed locally and `public/models/` contains `0` `.glb` files. No cloth physics is claimed.
5. **Distributed Rate Limiting:** In-memory sliding-window limiter (`src/lib/security/rate-limit.ts`) protects single-node runs; upgrade to Upstash Redis / Vercel WAF before high-traffic production launch.
6. **Admin Operational Dashboard UI:** Server-side RBAC gate (`/admin`) and atomic inventory RPCs are built; rich visual CRUD screens remain post-staging scope.
7. **Transactional Email & PDF Invoices:** `notifications` queue and printable HTML invoice foundation are implemented; Resend delivery and automated PDF generation into private Storage follow cloud setup.
