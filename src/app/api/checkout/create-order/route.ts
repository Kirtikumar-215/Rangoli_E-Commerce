import { NextResponse } from 'next/server';
import { createOrderSchema } from '@/lib/validation/checkout';
import { createCheckoutOrder, OrderServiceError } from '@/lib/orders/order-service';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rate-limit';

/**
 * Authoritative Server-Side Order Creation + Inventory Reservation + Razorpay Order.
 * Requires Supabase + Razorpay Test Mode credentials; fails closed (503) otherwise.
 */
export async function POST(request: Request) {
  const rl = checkRateLimit({
    key: `checkout-create:${getClientIdentifier(request)}`,
    limit: 15,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many order attempts. Please wait a moment and retry.', code: 'RATE_LIMITED' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } },
    );
  }
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please check your checkout details.', details: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const result = await createCheckoutOrder(parsed.data);
    return NextResponse.json(result, {
      status: result.reused ? 200 : 201,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    if (err instanceof OrderServiceError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.httpStatus, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    return NextResponse.json(
      { error: 'Unable to create order right now.', code: 'INTERNAL' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
