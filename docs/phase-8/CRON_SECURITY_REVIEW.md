# RANGOLI — Cron Endpoint Security & Reliability Review

**Endpoint:** `src/app/api/cron/release-reservations/route.ts`  
**Service:** `releaseExpiredReservations()` in `src/lib/orders/order-service.ts`  
**Database RPC:** `public.release_inventory_reservation()` in `supabase/migrations/20261219000400_inventory_and_ledger.sql`  
**Review Mode:** Read-only logic audit (`vercel.json` updated for Hobby; endpoint & reservation release logic kept **unchanged**).

---

## 1. Authentication & Secret Hygiene

| Control | Implementation | Verdict |
| --- | --- | :---: |
| Required Header | `Authorization: Bearer <CRON_SECRET>` | **PASS** |
| Secret Strength Guard | Rejects empty secret or `< 24` chars (`if (!secret \|\| secret.length < 24) return false`) | **PASS** |
| Constant-Time Comparison | `crypto.timingSafeEqual(a, b)` after explicit UTF-8 byte-length equality check | **PASS** |
| Method Parity | `export { POST as GET };` — both `GET` and `POST` execute identical `verifyCronSecret()` | **PASS** |
| Fail-Closed Behavior | Missing `CRON_SECRET` env var rejects **every** request with `401 Unauthorized` | **PASS** |
| Error Sanitization | Returns generic `{"error":"Unauthorized"}` (`401`) or `{"error":"Reservation release task failed."}` (`500`) — zero stack traces, SQL errors, or secrets exposed | **PASS** |
| Caching Disabled | Successful `200` responses include `Cache-Control: no-store` | **PASS** |
| No Secret in URL | Token read exclusively from `authorization` HTTP header, never query string | **PASS** |

---

## 2. Idempotency, Concurrency & Transaction Safety

### Database Layer (`public.release_inventory_reservation`)
- Runs as a single PostgreSQL transaction inside `SECURITY DEFINER` (`SET search_path = public, pg_temp`), granted exclusively to `service_role`.
- Locks reservation row first: `SELECT * INTO v_res FROM public.inventory_reservations WHERE id = p_reservation_id FOR UPDATE;`
- **Strict Idempotency Guard:** `IF v_res.status <> 'active' THEN RETURN v_res; END IF;` — repeated or concurrent calls **never** double-release stock or insert duplicate `RELEASE` ledger entries.
- Locks inventory row: `SELECT * INTO v_inv FROM public.inventory WHERE variant_id = ... AND store_location_id = ... FOR UPDATE;`
- Clamps reserved safely: `GREATEST(v_inv.reserved - v_res.quantity, 0)`.
- Updates reservation `status = 'expired'` and appends exactly **one** compensating `RELEASE` row to immutable `stock_movements`.

### Razorpay Pre-Release Reconciliation
- Before releasing any expired hold, if Razorpay is configured, queries `fetchRazorpayOrderPayments(provider_order_id)`.
- If a late `captured` UPI/card payment is found, calls idempotent `finalizeVerifiedPayment()` instead of releasing the reserved saree!
- If the Razorpay HTTP call fails/times out, the `catch` block executes `continue` (fails safe: leaves hold active and retries next 5-minute tick rather than falsely releasing a paid saree).

---

## 3. Identified Hardening Observations (Non-Blocking for Staging Launch)

1. **Sequential Razorpay Calls vs. Function Timeout (`MEDIUM` at High Volume):**
   - Query selects up to **`.limit(50)`** expired rows and calls `fetchRazorpayOrderPayments()` sequentially with a `10s` per-call `AbortSignal.timeout(10000)`.
   - On typical staging/low-to-medium traffic (0–3 expired holds per 5 min), runtime is `< 1–2s`. During a large flash-sale outage where all 50 orders hang at Razorpay, sequential waits could hit Vercel Hobby's function timeout (partial progress is still safe because each RPC commits independently and the next tick resumes remaining rows!).
   - *Future hardening (post-staging):* Reduce batch size (e.g., `.limit(10)`) or track elapsed wall-clock budget and break early before timeout.
2. **Response Counter Accuracy Under Concurrent Overlap (`LOW`):**
   - If two invocations overlap on the exact same `active` row, PostgreSQL `FOR UPDATE` guarantees zero double-release, **but** both JS loops increment `released += 1` because `releaseInventoryReservation()` currently returns the row without flagging whether it was a no-op.
   - *Future hardening (optional):* Check returned `reservation.status === 'expired'` or compare before/after timestamp when reporting telemetry metrics.
3. **Vercel Preview Protection Interaction (`INFO`):**
   - Ensure Vercel Deployment Protection / Authentication is either configured with an Automation Bypass or disabled on the dedicated staging cron host so `cron-job.org` reaches the route handler directly.
4. **External Scheduler Header Privacy (`INFO`):**
   - Only use schedulers that send `Authorization` over **HTTPS TLS** and never log raw secret header values publicly.

---

## 4. Official Vercel Hobby Reference Summary
- Legacy `vercel.json` `crons` on **Hobby** are limited to **once per day** and fail build-time validation on sub-daily expressions like `*/5 * * * *`.
- `vercel.json` has been updated to remove the `crons` block while preserving `regions: ["bom1"]` and `framework: "nextjs"`.
- Verified via `tests/unit/phase5-checkout-payments.test.ts` and `tests/unit/phase8-cron-hobby.test.ts`.
