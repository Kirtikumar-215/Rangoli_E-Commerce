# RANGOLI — Maintenance Guide

- **Node.js Runtime:** Keep pinned on Node `24 LTS` (`.nvmrc`, `.node-version`, `package.json`).
- **Dependency Updates:** Monthly `npm audit --audit-level=high` + reproducible `package-lock.json` updates (never use `--force` or `--legacy-peer-deps`).
- **Routine Verification Before Every Release:**
  ```bash
  npm run env:check
  npm run assets:validate
  npm run lint
  npm run typecheck
  npm run test
  npm run build
  npm run test:e2e
  ```
- **Cron & Health Monitoring:** Monitor `GET /api/health` (`200 OK`) and verify `/api/cron/release-reservations` executes every 5 minutes in Vercel Logs.
- **Secret Rotation:** Rotate `CRON_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and API keys periodically inside Vercel & provider dashboards (zero downtime if coordinated carefully).
- **Transitive Peer Note:** Monitor `eslint-config-next` updates for official ESLint 10 peer range alignment.
