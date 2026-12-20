import { NextResponse } from 'next/server';
import { verifyPaymentSchema } from '@/lib/validation/checkout';
import {
  getRazorpayConfigStatus,
  verifyRazorpayPaymentSignature,
} from '@/lib/integrations/razorpay';
import { finalizeVerifiedPayment, OrderServiceError } from '@/lib/orders/order-service';
import { createSupabaseServiceRoleClient } from '@/lib/supabase/service-role';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rate-limit';

/**
 * Server-Side Razorpay Checkout Callback Verification.
 * Never marks an order paid from frontend callback alone — verifies HMAC-SHA256
 * with constant-time comparison and checks exact DB payment amount!
 */
export async function POST(request: Request) {
  const rl = checkRateLimit({
    key: `payment-verify:${getClientIdentifier(request)}`,
    limit: 20,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many verification attempts. Please wait briefly.', code: 'RATE_LIMITED' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } },
    );
  }
  const rzpStatus = getRazorpayConfigStatus();
  if (!rzpStatus.configured) {
    return NextResponse.json(
      {
        error: rzpStatus.reason ?? 'Razorpay Test Mode is not configured.',
        code: 'CONFIG_REQUIRED',
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = verifyPaymentSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid payment verification payload.' },
      { status: 400 },
    );
  }

  const validSignature = verifyRazorpayPaymentSignature({
    razorpayOrderId: parsed.data.razorpayOrderId,
    razorpayPaymentId: parsed.data.razorpayPaymentId,
    razorpaySignature: parsed.data.razorpaySignature,
  });

  if (!validSignature) {
    return NextResponse.json(
      { error: 'Payment signature verification failed.', code: 'INVALID_SIGNATURE' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const admin = createSupabaseServiceRoleClient();
    const { data: payRow } = await admin
      .from('payments')
      .select('amount_paise, currency')
      .eq('provider_order_id', parsed.data.razorpayOrderId)
      .maybeSingle();

    if (!payRow) {
      return NextResponse.json(
        { error: 'Payment record not found.', code: 'NOT_FOUND' },
        { status: 404 },
      );
    }

    const result = await finalizeVerifiedPayment({
      orderId: parsed.data.orderId,
      providerOrderId: parsed.data.razorpayOrderId,
      providerPaymentId: parsed.data.razorpayPaymentId,
      amountPaise: Number(payRow.amount_paise),
      currency: payRow.currency as string,
      signatureVerified: true,
      meta: { source: 'checkout_callback_verified' },
    });

    return NextResponse.json(result, {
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
      { error: 'Could not finalize verified payment.', code: 'INTERNAL' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
