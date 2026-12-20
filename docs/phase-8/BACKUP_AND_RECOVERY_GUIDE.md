# RANGOLI — Backup & Recovery Guide

- **Database Backups:** Enable Supabase Point-in-Time Recovery (PITR) + automated daily encrypted PostgreSQL snapshots on Production (`ap-south-1`). Test restore quarterly into a throwaway branch/project.
- **Immutable Ledger Recovery:** `stock_movements` and `audit_logs` are append-only; recover human inventory count mistakes via compensating `ADJUSTMENT_GAIN` / `ADJUSTMENT_LOSS` RPC entries (with mandatory reason) — never alter history.
- **Storage Assets:** Keep versioned immutable keys (`v1/`, `v2/`) and maintain an offline client backup of genuine product photography and Blender source `.blend` files.
- **Application Rollback:** Use Vercel Instant Rollback to re-promote the previous verified production deployment. Keep SQL migrations strictly additive/backward-compatible so code rollback never breaks the schema.
- **Webhook Recovery:** Failed webhook events remain recorded in `webhook_events` (`status = 'failed'`) for inspection and safe replay via Razorpay Dashboard.
