import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

vi.mock('server-only', () => ({}));

const { mockRelease } = vi.hoisted(() => ({
  mockRelease: vi.fn().mockResolvedValue({ checked: 2, released: 1, reconciled: 1 }),
}));
vi.mock('@/lib/orders/order-service', async () => {
  const actual = await vi.importActual<typeof import('@/lib/orders/order-service')>(
    '@/lib/orders/order-service',
  );
  return {
    ...actual,
    releaseExpiredReservations: mockRelease,
  };
});

import { GET, POST } from '@/app/api/cron/release-reservations/route';

describe('Vercel Hobby compatibility & cron endpoint security', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
    mockRelease.mockClear();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('removes unsupported sub-daily Vercel Cron registration from vercel.json', () => {
    const raw = fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8');
    const cfg = JSON.parse(raw) as {
      framework?: string;
      regions?: string[];
      crons?: Array<{ path: string; schedule: string }>;
    };
    expect(cfg.framework).toBe('nextjs');
    expect(cfg.regions).toEqual(['bom1']);
    expect(cfg.crons).toBeUndefined();
  });

  it('rejects unauthenticated, malformed, short-secret, and wrong-token GET/POST calls without leaking secrets', async () => {
    delete process.env.CRON_SECRET;
    const unconfigured = await GET(
      new Request('http://localhost/api/cron/release-reservations'),
    );
    expect(unconfigured.status).toBe(401);

    process.env.CRON_SECRET = 'short-secret';
    const shortRes = await GET(
      new Request('http://localhost/api/cron/release-reservations', {
        headers: { authorization: 'Bearer short-secret' },
      }),
    );
    expect(shortRes.status).toBe(401);

    const strongSecret = 'test_only_cron_secret_32_characters_long';
    process.env.CRON_SECRET = strongSecret;

    for (const headers of [
      {},
      { authorization: strongSecret }, // missing Bearer prefix
      { authorization: 'Bearer wrong_token_value_1234567890' },
    ] as Array<Record<string, string>>) {
      const res = await GET(
        new Request('http://localhost/api/cron/release-reservations', { headers }),
      );
      expect(res.status).toBe(401);
      const bodyText = await res.text();
      expect(bodyText).not.toContain(strongSecret);
    }

    expect(mockRelease).not.toHaveBeenCalled();
  });

  it('allows valid Bearer CRON_SECRET on both GET and POST with Cache-Control: no-store', async () => {
    const strongSecret = 'test_only_cron_secret_32_characters_long';
    process.env.CRON_SECRET = strongSecret;

    const getRes = await GET(
      new Request('http://localhost/api/cron/release-reservations', {
        headers: { authorization: `Bearer ${strongSecret}` },
      }),
    );
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get('cache-control')).toBe('no-store');
    expect(await getRes.json()).toEqual({ checked: 2, released: 1, reconciled: 1 });

    const postRes = await POST(
      new Request('http://localhost/api/cron/release-reservations', {
        method: 'POST',
        headers: { authorization: `Bearer ${strongSecret}` },
      }),
    );
    expect(postRes.status).toBe(200);
    expect(mockRelease).toHaveBeenCalledTimes(2);
  });
});
