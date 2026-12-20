import { NextResponse } from 'next/server';
import { z } from 'zod';
import { cancelOrderSchema } from '@/lib/validation/checkout';
import { cancelCustomerOrder, OrderServiceError } from '@/lib/orders/order-service';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rate-limit';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const rl = checkRateLimit({
    key: `order-cancel:${getClientIdentifier(request)}`,
    limit: 10,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait briefly.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } },
    );
  }
  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: 'Invalid order ID' }, { status: 400 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = cancelOrderSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please provide a valid cancellation reason.' },
      { status: 400 },
    );
  }

  try {
    const result = await cancelCustomerOrder({
      orderId: id,
      reason: parsed.data.reason,
    });
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    if (err instanceof OrderServiceError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.httpStatus, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    return NextResponse.json(
      { error: 'Could not cancel order.', code: 'INTERNAL' },
      { status: 500 },
    );
  }
}
