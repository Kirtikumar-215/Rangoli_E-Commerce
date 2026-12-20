import crypto from 'node:crypto';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  createOrderSchema,
  indianAddressSchema,
} from '@/lib/validation/checkout';
import {
  calculateShippingQuote,
  calculateTaxQuote,
  computePayableTotalPaise,
  evaluateCoupon,
} from '@/lib/orders/pricing';
import {
  canCancelOrder,
  canTransitionOrder,
  canTransitionPayment,
  formatInvoiceNumber,
  generateOrderNumber,
  getIndianFinancialYearLabel,
  validateRefundRequest,
} from '@/lib/orders/state-machine';
import {
  getRazorpayConfigStatus,
  sanitizeProviderMeta,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '@/lib/integrations/razorpay';
import { POST as previewCheckoutPost } from '@/app/api/checkout/preview/route';
import { POST as createOrderPost } from '@/app/api/checkout/create-order/route';
import { POST as verifyPaymentPost } from '@/app/api/payments/verify/route';
import { POST as razorpayWebhookPost } from '@/app/api/webhooks/razorpay/route';
import { POST as releaseCronPost } from '@/app/api/cron/release-reservations/route';
import type { CouponRow } from '@/types/database';

const VALID_ADDRESS = {
  fullName: 'Test Customer',
  phone: '9876543210',
  addressLine1: '12 Heritage Lane',
  addressLine2: 'Apt 4B',
  landmark: 'Near Clock Tower',
  city: 'Mumbai',
  state: 'Maharashtra' as const,
  pincode: '400001',
};

const BASE_COUPON: CouponRow = {
  id: '00000000-0000-4000-8000-000000000099',
  code: 'SILK10',
  description: '10% off silk test coupon',
  discount_type: 'percent',
  discount_value: 10,
  max_discount_paise: 300000, // cap ₹3,000
  min_order_paise: 1500000, // ₹15,000
  max_uses_total: 100,
  max_uses_per_user: 1,
  used_count: 5,
  starts_at: '2026-01-01T00:00:00Z',
  ends_at: '2027-12-31T23:59:59Z',
  is_active: true,
};

describe('Phase 5 checkout & Indian address validation', () => {
  it('validates Indian mobile numbers, 6-digit PINs, and required billing address', () => {
    expect(indianAddressSchema.safeParse(VALID_ADDRESS).success).toBe(true);
    expect(
      indianAddressSchema.safeParse({ ...VALID_ADDRESS, pincode: '012345' }).success,
    ).toBe(false);
    expect(
      indianAddressSchema.safeParse({ ...VALID_ADDRESS, phone: '1234567890' }).success,
    ).toBe(false);

    const missingBilling = createOrderSchema.safeParse({
      mode: 'guest',
      email: 'guest@example.com',
      phone: '9876543210',
      items: [
        {
          productId: 'sample-01',
          productSlug: 'sample-burgundy-zari-silk',
          variantId: 'var-01-burgundy',
          quantity: 1,
        },
      ],
      shippingAddress: VALID_ADDRESS,
      billingSameAsShipping: false,
      idempotencyKey: 'rng_test_idem_key_12345',
      termsAccepted: true,
    });
    expect(missingBilling.success).toBe(false);

    const missingTerms = createOrderSchema.safeParse({
      mode: 'guest',
      email: 'guest@example.com',
      phone: '9876543210',
      items: [
        {
          productId: 'sample-01',
          productSlug: 'sample-burgundy-zari-silk',
          variantId: 'var-01-burgundy',
          quantity: 1,
        },
      ],
      shippingAddress: VALID_ADDRESS,
      billingSameAsShipping: true,
      idempotencyKey: 'rng_test_idem_key_12345',
      termsAccepted: false,
    });
    expect(missingTerms.success).toBe(false);
  });
});

describe('Phase 5 pricing honesty, tax splits & coupon evaluation', () => {
  it('keeps shipping, COD, and GST explicitly pending when client config is absent', () => {
    const shipping = calculateShippingQuote({
      fulfillmentType: 'shipping',
      subtotalAfterDiscountPaise: 2450000,
    });
    expect(shipping.status).toBe('pending_client_config');
    expect(shipping.shippingPaise).toBe(0);
    expect(shipping.codAvailable).toBe(false);

    const pendingTax = calculateTaxQuote({
      lines: [{ taxableAmountPaise: 2450000, verifiedGstRateBps: null }],
      placeOfSupplyState: 'Maharashtra',
      config: { taxEnabled: false, sellerState: null, sellerGstin: null },
    });
    expect(pendingTax.status).toBe('pending_client_config');
    expect(pendingTax.taxPaise).toBe(0);
    expect(pendingTax.cgstPaise + pendingTax.sgstPaise + pendingTax.igstPaise).toBe(0);
  });

  it('splits GST cleanly into CGST+SGST (intra-state) or IGST (inter-state) when verified config exists', () => {
    const cfg = {
      taxEnabled: true,
      sellerState: 'Maharashtra',
      sellerGstin: '27TESTG1234F1Z5',
    };

    const intra = calculateTaxQuote({
      lines: [{ taxableAmountPaise: 100001, verifiedGstRateBps: 500 }], // odd paise rounding test
      placeOfSupplyState: 'Maharashtra',
      config: cfg,
    });
    expect(intra.status).toBe('configured');
    expect(intra.igstPaise).toBe(0);
    expect(intra.cgstPaise + intra.sgstPaise).toBe(intra.taxPaise);

    const inter = calculateTaxQuote({
      lines: [{ taxableAmountPaise: 2000000, verifiedGstRateBps: 500 }],
      placeOfSupplyState: 'Karnataka',
      config: cfg,
    });
    expect(inter.cgstPaise).toBe(0);
    expect(inter.sgstPaise).toBe(0);
    expect(inter.igstPaise).toBe(100000);
    expect(inter.taxPaise).toBe(100000);
  });

  it('enforces coupon caps, expiry, inactive status, min order & per-user limits', () => {
    const now = new Date('2026-12-19T12:00:00Z');

    // 10% of ₹40,000 = ₹4,000, capped at max_discount_paise = ₹3,000 (300000)
    const capped = evaluateCoupon({
      coupon: BASE_COUPON,
      requestedCode: 'SILK10',
      subtotalPaise: 4000000,
      now,
    });
    expect(capped.applied).toBe(true);
    expect(capped.discountPaise).toBe(300000);

    // Below min order
    expect(
      evaluateCoupon({
        coupon: BASE_COUPON,
        requestedCode: 'SILK10',
        subtotalPaise: 1000000,
        now,
      }).applied,
    ).toBe(false);

    // Exceeded per-user limit
    expect(
      evaluateCoupon({
        coupon: BASE_COUPON,
        requestedCode: 'SILK10',
        subtotalPaise: 2500000,
        userRedemptionCount: 1,
        now,
      }).applied,
    ).toBe(false);

    // Expired coupon
    expect(
      evaluateCoupon({
        coupon: { ...BASE_COUPON, ends_at: '2026-01-01T00:00:00Z' },
        requestedCode: 'SILK10',
        subtotalPaise: 2500000,
        now,
      }).applied,
    ).toBe(false);

    // Flat coupon capped at subtotal
    const flat = evaluateCoupon({
      coupon: {
        ...BASE_COUPON,
        discount_type: 'flat_paise',
        discount_value: 5000000,
        min_order_paise: 0,
      },
      requestedCode: 'FLAT',
      subtotalPaise: 1200000,
      now,
    });
    expect(flat.discountPaise).toBe(1200000);
    expect(
      computePayableTotalPaise({
        subtotalPaise: 1200000,
        discountPaise: 1200000,
        shippingPaise: 0,
        taxPaise: 0,
      }),
    ).toBe(0);
  });
});

describe('Phase 5 order, payment & refund state machines', () => {
  it('enforces reconciliation-safe payment transitions & cancellation windows', () => {
    expect(canTransitionPayment('created', 'captured')).toBe(true);
    expect(canTransitionPayment('failed', 'captured')).toBe(true); // late UPI capture
    expect(canTransitionPayment('captured', 'failed')).toBe(false); // NEVER regress!
    expect(canTransitionPayment('refunded', 'captured')).toBe(false);

    expect(canCancelOrder('pending_payment')).toBe(true);
    expect(canCancelOrder('confirmed')).toBe(true);
    expect(canCancelOrder('shipped')).toBe(false);
    expect(canCancelOrder('delivered')).toBe(false);
    expect(canTransitionOrder('shipped', 'cancelled')).toBe(false);

    expect(generateOrderNumber(new Date('2026-12-19T00:00:00Z'))).toMatch(
      /^RNG-20261219-[A-F0-9]{6}$/,
    );
    expect(getIndianFinancialYearLabel(new Date('2026-12-19T00:00:00Z'))).toBe('FY26-27');
    expect(getIndianFinancialYearLabel(new Date('2027-02-10T00:00:00Z'))).toBe('FY26-27');
    expect(formatInvoiceNumber('FY26-27', 7)).toBe('RNG/FY26-27/00007');
  });

  it('caps refunds at remaining captured balance and sets partial/full status', () => {
    expect(
      validateRefundRequest({
        paymentStatus: 'failed',
        capturedAmountPaise: 100000,
        alreadyRefundedPaise: 0,
        requestedAmountPaise: 50000,
      }).ok,
    ).toBe(false);

    expect(
      validateRefundRequest({
        paymentStatus: 'captured',
        capturedAmountPaise: 100000,
        alreadyRefundedPaise: 60000,
        requestedAmountPaise: 50000,
      }).ok,
    ).toBe(false);

    expect(
      validateRefundRequest({
        paymentStatus: 'captured',
        capturedAmountPaise: 100000,
        alreadyRefundedPaise: 0,
        requestedAmountPaise: 40000,
      }),
    ).toEqual({ ok: true, nextPaymentStatus: 'partially_refunded' });

    expect(
      validateRefundRequest({
        paymentStatus: 'partially_refunded',
        capturedAmountPaise: 100000,
        alreadyRefundedPaise: 40000,
        requestedAmountPaise: 60000,
      }),
    ).toEqual({ ok: true, nextPaymentStatus: 'refunded' });
  });
});

describe('Phase 5 Razorpay signature security & fail-closed routes', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
    delete process.env.RAZORPAY_ALLOW_LIVE;
    delete process.env.RAZORPAY_MODE;
    delete process.env.CRON_SECRET;
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('blocks live rzp_live_ keys by default in Phase 5', () => {
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID = 'rzp_live_1234567890abcd';
    process.env.RAZORPAY_KEY_SECRET = 'secret_value_placeholder_123456';
    const status = getRazorpayConfigStatus();
    expect(status.configured).toBe(false);
    expect(status.mode).toBe('blocked');
  });

  it('verifies valid HMAC-SHA256 callback & raw-body webhook signatures and rejects tampering', () => {
    const keySecret = 'test_key_secret_987654321';
    const validCallbackSig = crypto
      .createHmac('sha256', keySecret)
      .update('order_test_1|pay_test_1', 'utf8')
      .digest('hex');

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: 'order_test_1',
        razorpayPaymentId: 'pay_test_1',
        razorpaySignature: validCallbackSig,
        keySecret,
      }),
    ).toBe(true);
    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: 'order_test_1',
        razorpayPaymentId: 'pay_test_tampered',
        razorpaySignature: validCallbackSig,
        keySecret,
      }),
    ).toBe(false);

    const whSecret = 'whsec_test_123456789';
    const rawBody = '{"event":"payment.captured","payload":{"payment":{"entity":{"id":"pay_1"}}}}';
    const whSig = crypto.createHmac('sha256', whSecret).update(rawBody, 'utf8').digest('hex');

    expect(
      verifyRazorpayWebhookSignature({ rawBody, signature: whSig, webhookSecret: whSecret }),
    ).toBe(true);
    // Whitespace alteration MUST break raw-body HMAC!
    expect(
      verifyRazorpayWebhookSignature({
        rawBody: rawBody + ' ',
        signature: whSig,
        webhookSecret: whSecret,
      }),
    ).toBe(false);

    const sanitized = sanitizeProviderMeta({
      id: 'pay_1',
      amount: 2450000,
      email: 'pii@example.com',
      contact: '9876543210',
      vpa: 'user@upi',
      card: { last4: '4242' },
    });
    expect(sanitized).toEqual({ id: 'pay_1', amount: 2450000 });
  });

  it('ignores client-tampered prices in /api/checkout/preview and fails closed on unconfigured endpoints', async () => {
    const previewRes = await previewCheckoutPost(
      new Request('http://localhost/api/checkout/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [
            {
              productId: 'sample-01',
              productSlug: 'sample-burgundy-zari-silk',
              variantId: 'var-01-burgundy',
              quantity: 1,
              pricePaise: 100, // tampered
            },
          ],
          shippingState: 'Maharashtra',
          totalPaise: 100, // tampered
        }),
      }),
    );
    expect(previewRes.status).toBe(200);
    const previewBody = await previewRes.json();
    expect(previewBody.payablePaise).toBe(2450000);
    expect(previewBody.shipping.status).toBe('pending_client_config');
    expect(previewBody.tax.status).toBe('pending_client_config');

    const createRes = await createOrderPost(
      new Request('http://localhost/api/checkout/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'guest',
          email: 'guest@example.com',
          phone: '9876543210',
          items: [
            {
              productId: 'sample-01',
              productSlug: 'sample-burgundy-zari-silk',
              variantId: 'var-01-burgundy',
              quantity: 1,
            },
          ],
          shippingAddress: VALID_ADDRESS,
          billingSameAsShipping: true,
          idempotencyKey: 'rng_test_idem_key_12345',
          termsAccepted: true,
        }),
      }),
    );
    expect(createRes.status).toBe(503);

    const verifyRes = await verifyPaymentPost(
      new Request('http://localhost/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }),
    );
    expect(verifyRes.status).toBe(503);

    process.env.RAZORPAY_WEBHOOK_SECRET = 'whsec_test_123456789';
    const badWhRes = await razorpayWebhookPost(
      new Request('http://localhost/api/webhooks/razorpay', {
        method: 'POST',
        headers: {
          'x-razorpay-signature': 'deadbeef',
          'x-razorpay-event-id': 'evt_1',
        },
        body: '{}',
      }),
    );
    expect(badWhRes.status).toBe(400);

    process.env.CRON_SECRET = 'very-long-cron-secret-value-123456';
    const badCronRes = await releaseCronPost(
      new Request('http://localhost/api/cron/release-reservations', {
        method: 'POST',
        headers: { authorization: 'Bearer wrong-token' },
      }),
    );
    expect(badCronRes.status).toBe(401);
  });
});
