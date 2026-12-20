import { NextResponse } from 'next/server';
import { revalidateCartServerSide } from '@/lib/commerce/catalog-adapter';
import { checkoutPreviewSchema } from '@/lib/validation/checkout';
import {
  calculateShippingQuote,
  calculateTaxQuote,
  computePayableTotalPaise,
  evaluateCoupon,
  readSellerTaxConfigFromEnv,
} from '@/lib/orders/pricing';
import { getCheckoutPlatformStatus } from '@/lib/orders/order-service';
import { createSupabaseServiceRoleClient } from '@/lib/supabase/service-role';
import type { CouponRow } from '@/types/database';

/**
 * Authoritative Checkout Quote Endpoint (Preview + Live).
 * Never trusts client-provided prices, totals, shipping fees, GST, or coupon math.
 */
export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = checkoutPreviewSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid checkout details', details: parsed.error.issues },
      { status: 400 },
    );
  }

  const cartSummary = await revalidateCartServerSide(parsed.data.items);
  const platform = getCheckoutPlatformStatus();

  let couponRow: CouponRow | null = null;
  if (parsed.data.couponCode && platform.serviceRoleConfigured && platform.supabaseConfigured) {
    try {
      const admin = createSupabaseServiceRoleClient();
      const { data } = await admin
        .from('coupons')
        .select('*')
        .ilike('code', parsed.data.couponCode)
        .maybeSingle();
      couponRow = (data as CouponRow | null) ?? null;
    } catch {
      couponRow = null;
    }
  }

  const couponEval = parsed.data.couponCode
    ? platform.supabaseConfigured && platform.serviceRoleConfigured
      ? evaluateCoupon({
          coupon: couponRow,
          requestedCode: parsed.data.couponCode,
          subtotalPaise: cartSummary.subtotalPaise,
        })
      : {
          applied: false,
          code: parsed.data.couponCode,
          couponId: null,
          discountPaise: 0,
          error:
            'Coupon validation requires live Supabase database configuration (pending Q-15).',
        }
    : { applied: false, code: null, couponId: null, discountPaise: 0, error: null };

  const shipping = calculateShippingQuote({
    fulfillmentType: parsed.data.fulfillmentType,
    subtotalAfterDiscountPaise: cartSummary.subtotalPaise - couponEval.discountPaise,
  });

  // In preview mode, verifiedGstRateBps is strictly null -> never guesses tax!
  const tax = calculateTaxQuote({
    lines: cartSummary.lines.map((l) => ({
      taxableAmountPaise: l.lineSubtotalPaise,
      verifiedGstRateBps: null,
    })),
    placeOfSupplyState: parsed.data.shippingState ?? null,
    config: readSellerTaxConfigFromEnv(),
  });

  const payablePaise = computePayableTotalPaise({
    subtotalPaise: cartSummary.subtotalPaise,
    discountPaise: couponEval.discountPaise,
    shippingPaise: shipping.shippingPaise,
    taxPaise: tax.taxPaise,
  });

  return NextResponse.json(
    {
      cart: cartSummary,
      coupon: couponEval,
      shipping,
      tax,
      payablePaise,
      platform: {
        supabaseConfigured: platform.supabaseConfigured,
        razorpayConfigured: platform.razorpay.configured,
        razorpayMode: platform.razorpay.mode,
        readyForLiveCheckout: platform.readyForLiveCheckout,
        reason: platform.razorpay.reason,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
