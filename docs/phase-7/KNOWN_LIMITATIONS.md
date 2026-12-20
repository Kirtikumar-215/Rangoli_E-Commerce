# RANGOLI — Phase 7 Known Limitations & Production Blockers

## Critical External Blockers (Must Resolve Before Production Launch)
1. **No Cloud Credentials Configured (`F-08`):** Supabase staging/production (`ap-south-1`), Razorpay Test Mode (`rzp_test_*`), `CRON_SECRET`, and Resend email provider keys are absent locally.
2. **Pending Client Business/Legal Decisions (`F-09`, `Q-01`–`Q-17`):** Legal entity name, GSTIN, state code, CA-verified HSN/GST rates, shipping fees/courier SLA, COD eligibility, return window policy, Grievance Officer, flagship store address/hours/phone, and official social handles.
3. **Pending Genuine Media & 3D Assets (`F-10`):** Replace temporary editorial images in `public/images/` and supply Blender-exported Draco/KTX2 `.glb` saree models + matching WASM decoders (`public/decoders/`).
4. **Full Admin Operational UI:** Server-side RBAC gate (`/admin`) and atomic inventory RPCs exist; full catalogue/order/inventory management dashboard UI remains post-staging scope.

## Architectural & Operational Notes
- **Rate Limiter (`F-02`):** In-memory sliding-window limiter protects single-node/local runs; switch to Upstash Redis or Vercel WAF before multi-instance production scaling.
- **Node Runtime (`F-11`):** Local machine runs Node `v26.12.1` (target pin remains Node `24 LTS`).
- **Git Repo (`F-12`):** Workspace is not initialized as a Git repository.
- **Preview Indexing:** Keep `robots: { index: false, follow: false }` until Phase 8 production launch checklist passes.
