# RANGOLI — Production Launch Checklist

Complete **every** item below with explicit client & engineering sign-off before opening public traffic or enabling live payments:

- [ ] **Git & CI/CD:** Private Git repository connected to Vercel; branch protection enabled.
- [ ] **Custom Domain & DNS:** Domain mapped in Vercel; HTTPS active; `NEXT_PUBLIC_SITE_URL` updated to canonical `https://` domain.
- [ ] **Supabase Production (`ap-south-1`):** Separate project from staging; 7 migrations applied; `seed.sql` **NOT** executed; PITR & daily backups enabled.
- [ ] **Razorpay Live Activation (Explicit Written Approval Required):** KYC approved, `rzp_live_*` keys set strictly in Vercel Production env, `RAZORPAY_MODE=live`, `RAZORPAY_ALLOW_LIVE=true`, live webhook registered at `/api/webhooks/razorpay`.
- [ ] **Cron Active:** Verify Vercel Cron runs `/api/cron/release-reservations` every 5 min with `CRON_SECRET` (`>= 24 chars`).
- [ ] **GST & Legal Pages:** CA-verified seller GSTIN/state/HSN/GST rates enabled (`RANGOLI_TAX_ENABLED=true`); Privacy Policy, Terms, Shipping, Return/Refund, and Grievance Officer pages published.
- [ ] **Transactional Email:** Resend domain verified (SPF, DKIM, DMARC) and `RESEND_API_KEY` wired.
- [ ] **Shared Rate Limiting:** Upgrade `src/lib/security/rate-limit.ts` to Upstash Redis or Vercel WAF rules.
- [ ] **Monitoring & Error Tracking:** Configure Sentry DSN + uptime alert on `GET /api/health`.
- [ ] **Real Media & 3D Assets:** All temporary images replaced; approved `.glb` models pass `npm run assets:validate`; matching WASM decoders placed in `public/decoders/`.
- [ ] **SEO Flip:** Change `robots: { index: false, follow: false }` in `src/app/layout.tsx` to `{ index: true, follow: true }`; connect live DB product URLs to `src/app/sitemap.ts`.
- [ ] **Final Live Smoke Test:** One low-value real transaction → capture → webhook → invoice → cancel/refund reconciliation.
