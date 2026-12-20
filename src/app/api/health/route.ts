import { NextResponse } from 'next/server';
import { getCheckoutPlatformStatus } from '@/lib/orders/order-service';

/**
 * Lightweight, non-sensitive uptime & readiness probe.
 * NEVER leaks secret values, internal URLs, or database error messages.
 */
export async function GET() {
  const platform = getCheckoutPlatformStatus();
  return NextResponse.json(
    {
      status: 'ok',
      checks: {
        supabaseConfigured: platform.supabaseConfigured,
        razorpayMode: platform.razorpay.mode,
        razorpayConfigured: platform.razorpay.configured,
        taxConfigStatus: platform.taxStatus,
        shippingConfigStatus: platform.shippingStatus,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
