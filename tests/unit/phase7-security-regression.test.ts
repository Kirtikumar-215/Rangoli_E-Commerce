import { describe, expect, it, vi, beforeEach } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  checkRateLimit,
  resetRateLimitsForTest,
} from '@/lib/security/rate-limit';
import { GET as healthGet } from '@/app/api/health/route';
import { POST as cancelOrderPost } from '@/app/api/orders/[id]/cancel/route';
import { queryCatalogue } from '@/lib/commerce/catalog-adapter';

describe('Phase 7 security, rate-limit & audit regressions', () => {
  beforeEach(() => {
    resetRateLimitsForTest();
  });

  it('enforces sliding-window rate limits and resets after window expiry', () => {
    const t0 = 1_700_000_000_000;
    expect(checkRateLimit({ key: 'ip:1', limit: 2, windowMs: 1000, now: t0 }).allowed).toBe(
      true,
    );
    expect(
      checkRateLimit({ key: 'ip:1', limit: 2, windowMs: 1000, now: t0 + 100 }).allowed,
    ).toBe(true);
    const blocked = checkRateLimit({ key: 'ip:1', limit: 2, windowMs: 1000, now: t0 + 200 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);

    // Resets cleanly after window expires
    expect(
      checkRateLimit({ key: 'ip:1', limit: 2, windowMs: 1000, now: t0 + 1100 }).allowed,
    ).toBe(true);
  });

  it('returns 429 Too Many Requests with Retry-After on excessive cancel API calls', async () => {
    const orderId = '00000000-0000-4000-8000-000000000001';
    let lastStatus = 200;
    let retryAfter: string | null = null;

    for (let i = 0; i < 11; i++) {
      const req = new Request(`http://localhost/api/orders/${orderId}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '203.0.113.77',
        },
        body: JSON.stringify({ reason: 'Changed mind' }),
      });
      const res = await cancelOrderPost(req, { params: Promise.resolve({ id: orderId }) });
      lastStatus = res.status;
      retryAfter = res.headers.get('retry-after');
    }

    expect(lastStatus).toBe(429);
    expect(retryAfter).toBeTruthy();
  });

  it('exposes safe non-secret diagnostics on GET /api/health', async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).not.toMatch(/SERVICE_ROLE|KEY_SECRET|WEBHOOK_SECRET|rzp_live_/i);

    const body = JSON.parse(text);
    expect(body.status).toBe('ok');
    expect(body.checks).toHaveProperty('supabaseConfigured');
    expect(body.checks).toHaveProperty('razorpayMode');
  });

  it('regression: collection catalogue honors price_asc sorting', async () => {
    const res = await queryCatalogue({
      collection: 'heirloom-edit',
      sort: 'price_asc',
      pageSize: 10,
    });
    expect(res.items.length).toBeGreaterThanOrEqual(4);
    const prices = res.items.map((p) =>
      Math.min(...p.variants.map((v) => v.pricePaise)),
    );
    const sorted = [...prices].sort((a, b) => a - b);
    expect(prices).toEqual(sorted);
  });
});
