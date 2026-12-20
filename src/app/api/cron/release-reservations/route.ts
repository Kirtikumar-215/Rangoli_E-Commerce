import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { releaseExpiredReservations } from '@/lib/orders/order-service';

function verifyCronSecret(authHeader: string | null): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || secret.length < 24 || !authHeader?.startsWith('Bearer ')) {
    return false;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const a = Buffer.from(secret, 'utf8');
  const b = Buffer.from(token, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Scheduled Reservation Expiry Cron Endpoint.
 * Protected via constant-time `CRON_SECRET` Bearer verification.
 * Supports both GET (Vercel Cron) and POST (manual/scheduler trigger).
 */
export async function POST(request: Request) {
  if (!verifyCronSecret(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await releaseExpiredReservations();
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json(
      { error: 'Reservation release task failed.' },
      { status: 500 },
    );
  }
}

export { POST as GET };
