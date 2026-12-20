import type { CouponRow } from '@/types/database';

/**
 * Authoritative checkout pricing calculators (integer paise ONLY).
 *
 * STRICT BUSINESS RULE:
 * Never invent shipping fees, GST rates, or COD availability!
 * Until the client approves real rates & provides seller GSTIN/state, both shipping
 * and tax adapters explicitly report `status: 'pending_client_config'` with 0 paise.
 */

export type PolicyConfigStatus = 'configured' | 'pending_client_config';

export interface ShippingQuote {
  status: PolicyConfigStatus;
  shippingPaise: number;
  codAvailable: false;
  label: string;
  note: string;
}

export interface TaxQuote {
  status: PolicyConfigStatus;
  taxPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  placeOfSupplyState: string | null;
  label: string;
  note: string;
}

export interface CouponEvaluation {
  applied: boolean;
  code: string | null;
  couponId: string | null;
  discountPaise: number;
  error: string | null;
}

export interface SellerTaxConfig {
  taxEnabled: boolean;
  sellerState: string | null;
  sellerGstin: string | null;
}

export function readSellerTaxConfigFromEnv(): SellerTaxConfig {
  const enabled = process.env.RANGOLI_TAX_ENABLED === 'true';
  const sellerState = process.env.RANGOLI_SELLER_STATE_CODE?.trim() || null;
  const sellerGstin = process.env.RANGOLI_SELLER_GSTIN?.trim() || null;
  return {
    taxEnabled: enabled && Boolean(sellerState) && Boolean(sellerGstin),
    sellerState,
    sellerGstin,
  };
}

/**
 * Shipping Calculation Adapter.
 * Pending client courier contract & fee schedule (`Q-08`).
 * Never invents flat fees, free-shipping thresholds, or COD availability.
 */
export function calculateShippingQuote(params: {
  fulfillmentType: 'shipping' | 'store_pickup';
  subtotalAfterDiscountPaise: number;
  pincode?: string;
}): ShippingQuote {
  if (params.fulfillmentType === 'store_pickup') {
    return {
      status: 'pending_client_config',
      shippingPaise: 0,
      codAvailable: false,
      label: 'Physical Store Pickup (Confirm Location & Hours)',
      note: 'Store address and pickup hours remain pending client confirmation.',
    };
  }

  return {
    status: 'pending_client_config',
    shippingPaise: 0,
    codAvailable: false,
    label: 'Pending Client Shipping Policy',
    note: 'Courier partner, shipping fees, dispatch SLA, and COD eligibility are pending client confirmation — no fee is invented here.',
  };
}

/**
 * Tax / GST Calculation Adapter.
 * Enforces `taxPaise === cgstPaise + sgstPaise + igstPaise` (`orders_tax_split_valid`).
 * Only calculates GST when BOTH `taxEnabled` AND verified item `gstRateBps` are provided!
 */
export function calculateTaxQuote(params: {
  lines: Array<{ taxableAmountPaise: number; verifiedGstRateBps: number | null }>;
  placeOfSupplyState: string | null;
  config: SellerTaxConfig;
}): TaxQuote {
  const { lines, placeOfSupplyState, config } = params;

  const hasAllVerifiedRates =
    lines.length > 0 &&
    lines.every(
      (l) =>
        typeof l.verifiedGstRateBps === 'number' &&
        Number.isInteger(l.verifiedGstRateBps) &&
        l.verifiedGstRateBps >= 0 &&
        l.verifiedGstRateBps <= 2800,
    );

  if (!config.taxEnabled || !config.sellerState || !placeOfSupplyState || !hasAllVerifiedRates) {
    return {
      status: 'pending_client_config',
      taxPaise: 0,
      cgstPaise: 0,
      sgstPaise: 0,
      igstPaise: 0,
      placeOfSupplyState,
      label: 'GST Pending CA / Client Verification',
      note: 'Verified HSN codes, GST rates, seller GSTIN, and state of supply have not been configured yet. No tax rate is guessed.',
    };
  }

  const isIntraState =
    config.sellerState.trim().toLowerCase() === placeOfSupplyState.trim().toLowerCase();

  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;

  for (const line of lines) {
    const rateBps = line.verifiedGstRateBps ?? 0;
    const lineTax = Math.round((line.taxableAmountPaise * rateBps) / 10000);
    if (isIntraState) {
      const half = Math.floor(lineTax / 2);
      cgstPaise += half;
      sgstPaise += lineTax - half; // Guarantees exact integer sum = lineTax!
    } else {
      igstPaise += lineTax;
    }
  }

  const taxPaise = cgstPaise + sgstPaise + igstPaise;
  return {
    status: 'configured',
    taxPaise,
    cgstPaise,
    sgstPaise,
    igstPaise,
    placeOfSupplyState,
    label: isIntraState ? 'GST (CGST + SGST)' : 'GST (IGST)',
    note: `Calculated from CA-verified HSN/GST rates for ${placeOfSupplyState}.`,
  };
}

/**
 * Server-side coupon evaluator matching Phase 3 `public.coupons` schema.
 */
export function evaluateCoupon(params: {
  coupon: CouponRow | null;
  requestedCode: string | undefined;
  subtotalPaise: number;
  userRedemptionCount?: number;
  now?: Date;
}): CouponEvaluation {
  const { coupon, requestedCode, subtotalPaise, userRedemptionCount = 0, now = new Date() } =
    params;

  if (!requestedCode) {
    return { applied: false, code: null, couponId: null, discountPaise: 0, error: null };
  }

  if (!coupon) {
    return {
      applied: false,
      code: requestedCode,
      couponId: null,
      discountPaise: 0,
      error: 'Coupon code is not valid',
    };
  }

  if (!coupon.is_active) {
    return {
      applied: false,
      code: coupon.code,
      couponId: coupon.id,
      discountPaise: 0,
      error: 'This coupon is no longer active',
    };
  }

  if (coupon.starts_at && new Date(coupon.starts_at).getTime() > now.getTime()) {
    return {
      applied: false,
      code: coupon.code,
      couponId: coupon.id,
      discountPaise: 0,
      error: 'This coupon is not active yet',
    };
  }

  if (coupon.ends_at && new Date(coupon.ends_at).getTime() < now.getTime()) {
    return {
      applied: false,
      code: coupon.code,
      couponId: coupon.id,
      discountPaise: 0,
      error: 'This coupon has expired',
    };
  }

  if (coupon.max_uses_total !== null && coupon.used_count >= coupon.max_uses_total) {
    return {
      applied: false,
      code: coupon.code,
      couponId: coupon.id,
      discountPaise: 0,
      error: 'This coupon has reached its usage limit',
    };
  }

  if (
    coupon.max_uses_per_user !== null &&
    userRedemptionCount >= coupon.max_uses_per_user
  ) {
    return {
      applied: false,
      code: coupon.code,
      couponId: coupon.id,
      discountPaise: 0,
      error: 'You have already used this coupon the maximum number of times',
    };
  }

  if (subtotalPaise < coupon.min_order_paise) {
    return {
      applied: false,
      code: coupon.code,
      couponId: coupon.id,
      discountPaise: 0,
      error: `Minimum order value of ₹${Math.round(coupon.min_order_paise / 100).toLocaleString('en-IN')} required`,
    };
  }

  let rawDiscount = 0;
  if (coupon.discount_type === 'percent') {
    rawDiscount = Math.round((subtotalPaise * coupon.discount_value) / 100);
    if (coupon.max_discount_paise !== null) {
      rawDiscount = Math.min(rawDiscount, coupon.max_discount_paise);
    }
  } else {
    rawDiscount = coupon.discount_value;
  }

  const discountPaise = Math.max(0, Math.min(rawDiscount, subtotalPaise));
  return {
    applied: true,
    code: coupon.code,
    couponId: coupon.id,
    discountPaise,
    error: null,
  };
}

/**
 * Computes final integer-paise payable total.
 */
export function computePayableTotalPaise(params: {
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  taxPaise: number;
}): number {
  const discounted = Math.max(0, params.subtotalPaise - params.discountPaise);
  return discounted + Math.max(0, params.shippingPaise) + Math.max(0, params.taxPaise);
}
