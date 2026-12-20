import 'server-only';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createSupabaseServiceRoleClient } from '@/lib/supabase/service-role';
import { getAuthenticatedContext, hasAnyRole } from '@/lib/supabase/auth';
import {
  consumeInventoryReservation,
  releaseInventoryReservation,
  reserveInventoryForOrder,
} from '@/lib/services/inventory';
import {
  createRazorpayOrder,
  createRazorpayRefund,
  fetchRazorpayOrderPayments,
  getRazorpayConfigStatus,
  sanitizeProviderMeta,
} from '@/lib/integrations/razorpay';
import {
  calculateShippingQuote,
  calculateTaxQuote,
  computePayableTotalPaise,
  evaluateCoupon,
  readSellerTaxConfigFromEnv,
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
import type { CreateOrderInput } from '@/lib/validation/checkout';
import type {
  CouponRow,
  InventoryReservationRow,
  OrderItemRow,
  OrderRow,
  PaymentRow,
  PaymentStatus,
  ShipmentEventRow,
} from '@/types/database';

/**
 * Authoritative Server-Side Checkout & Order Lifecycle Service (Phase 5).
 *
 * Security Guarantees:
 * - Zero trust in client prices, totals, tax, shipping, or stock claims.
 * - Uses Phase 3 atomic inventory RPCs exclusively (`FOR UPDATE` row locking).
 * - Deduplicates orders via UNIQUE `orders.idempotency_key`.
 * - Payment state transitions are reconciliation-safe & idempotent.
 * - Never exposes raw database/provider error internals to browser callers.
 */

export interface OrderWithDetails {
  order: OrderRow;
  items: OrderItemRow[];
  payments: PaymentRow[];
  shipments: ShipmentEventRow[];
}

export class OrderServiceError extends Error {
  constructor(
    public readonly code:
      | 'CONFIG_REQUIRED'
      | 'UNAUTHORIZED'
      | 'FORBIDDEN'
      | 'NOT_FOUND'
      | 'OUT_OF_STOCK'
      | 'INVALID_COUPON'
      | 'INVALID_STATE'
      | 'AMOUNT_MISMATCH'
      | 'PAYMENT_ERROR'
      | 'INTERNAL',
    message: string,
    public readonly httpStatus: number,
  ) {
    super(message);
  }
}

export function getCheckoutPlatformStatus() {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
  const serviceRoleConfigured = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const razorpay = getRazorpayConfigStatus();
  const taxConfig = readSellerTaxConfigFromEnv();

  return {
    supabaseConfigured,
    serviceRoleConfigured,
    razorpay,
    taxStatus: taxConfig.taxEnabled ? 'configured' : 'pending_client_config',
    shippingStatus: 'pending_client_config',
    readyForLiveCheckout:
      supabaseConfigured && serviceRoleConfigured && razorpay.configured,
  } as const;
}

async function resolveDefaultFulfillLocationId(): Promise<string> {
  const admin = createSupabaseServiceRoleClient();
  const { data, error } = await admin
    .from('store_locations')
    .select('id')
    .eq('is_active', true)
    .eq('accepts_online_fulfillment', true)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !data?.id) {
    throw new OrderServiceError(
      'CONFIG_REQUIRED',
      'No active online fulfillment location is configured.',
      503,
    );
  }
  return data.id as string;
}

async function writeAuditLog(params: {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}) {
  const admin = createSupabaseServiceRoleClient();
  await admin.from('audit_logs').insert({
    actor_id: params.actorId,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId,
    before_json: params.before ?? null,
    after_json: params.after ?? null,
  });
}

async function nextInvoiceNumber(): Promise<string> {
  const admin = createSupabaseServiceRoleClient();
  const fyLabel = getIndianFinancialYearLabel();
  const { data: existing } = await admin
    .from('invoice_sequences')
    .select('last_seq')
    .eq('fy_label', fyLabel)
    .maybeSingle();

  const nextSeq = Number(existing?.last_seq ?? 0) + 1;
  await admin
    .from('invoice_sequences')
    .upsert({ fy_label: fyLabel, last_seq: nextSeq }, { onConflict: 'fy_label' });

  return formatInvoiceNumber(fyLabel, nextSeq);
}

/**
 * Creates a pending_payment order, atomically reserves inventory, holds coupon usage,
 * creates a Razorpay Test Mode order, and records the initial payment row.
 * Idempotent on `input.idempotencyKey`.
 */
export async function createCheckoutOrder(input: CreateOrderInput): Promise<{
  orderId: string;
  orderNumber: string;
  razorpayOrderId: string;
  amountPaise: number;
  currency: 'INR';
  keyId: string;
  reused: boolean;
}> {
  const platform = getCheckoutPlatformStatus();
  if (!platform.readyForLiveCheckout || !platform.razorpay.keyId) {
    throw new OrderServiceError(
      'CONFIG_REQUIRED',
      platform.razorpay.reason ??
        'Supabase and Razorpay Test Mode credentials are required before creating orders.',
      503,
    );
  }

  const ctx = await getAuthenticatedContext();
  if (input.mode === 'authenticated' && !ctx) {
    throw new OrderServiceError(
      'UNAUTHORIZED',
      'Please sign in to complete authenticated checkout.',
      401,
    );
  }

  const admin = createSupabaseServiceRoleClient();

  // 1. Idempotency check: duplicate submissions return existing order cleanly
  const { data: existingOrder } = await admin
    .from('orders')
    .select('id, order_number, total_paise, status')
    .eq('idempotency_key', input.idempotencyKey)
    .maybeSingle();

  if (existingOrder?.id) {
    const { data: existingPayment } = await admin
      .from('payments')
      .select('provider_order_id')
      .eq('order_id', existingOrder.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingPayment?.provider_order_id) {
      return {
        orderId: existingOrder.id as string,
        orderNumber: existingOrder.order_number as string,
        razorpayOrderId: existingPayment.provider_order_id as string,
        amountPaise: Number(existingOrder.total_paise),
        currency: 'INR',
        keyId: platform.razorpay.keyId,
        reused: true,
      };
    }
  }

  // 2. Authoritative server-side variant lookup (never trust client prices!)
  const variantIds = Array.from(new Set(input.items.map((i) => i.variantId)));
  const { data: variantRows, error: vErr } = await admin
    .from('product_variants')
    .select(
      'id, product_id, sku, color_name, price_paise, is_unique_piece, is_active, products!inner(name, hsn_code, gst_rate_bps, status, deleted_at)',
    )
    .in('id', variantIds);

  if (vErr || !variantRows || variantRows.length !== variantIds.length) {
    throw new OrderServiceError(
      'OUT_OF_STOCK',
      'One or more selected sarees are unavailable.',
      409,
    );
  }

  const qtyByVariant = new Map<string, number>();
  for (const item of input.items) {
    qtyByVariant.set(
      item.variantId,
      (qtyByVariant.get(item.variantId) ?? 0) + item.quantity,
    );
  }

  let subtotalPaise = 0;
  const lineSnapshots: Array<{
    variantId: string;
    productName: string;
    sku: string;
    colorName: string;
    hsnCode: string | null;
    gstRateBps: number | null;
    quantity: number;
    unitPricePaise: number;
    lineSubtotalPaise: number;
  }> = [];

  for (const v of variantRows) {
    const product = v.products as unknown as {
      name: string;
      hsn_code: string | null;
      gst_rate_bps: number | null;
      status: string;
      deleted_at: string | null;
    };
    if (!v.is_active || product.status !== 'active' || product.deleted_at !== null) {
      throw new OrderServiceError(
        'OUT_OF_STOCK',
        'One or more selected sarees are no longer available.',
        409,
      );
    }

    const qty = qtyByVariant.get(v.id as string) ?? 0;
    if (qty <= 0) continue;
    if (v.is_unique_piece && qty > 1) {
      throw new OrderServiceError(
        'OUT_OF_STOCK',
        'One-of-one sarees are limited to quantity 1.',
        409,
      );
    }

    const unitPrice = Number(v.price_paise);
    const lineSubtotal = unitPrice * qty;
    subtotalPaise += lineSubtotal;

    lineSnapshots.push({
      variantId: v.id as string,
      productName: product.name,
      sku: v.sku as string,
      colorName: v.color_name as string,
      hsnCode: product.hsn_code,
      gstRateBps: product.gst_rate_bps,
      quantity: qty,
      unitPricePaise: unitPrice,
      lineSubtotalPaise: lineSubtotal,
    });
  }

  // 3. Server-side coupon evaluation
  let couponRow: CouponRow | null = null;
  let userRedemptionCount = 0;
  if (input.couponCode) {
    const { data: cData } = await admin
      .from('coupons')
      .select('*')
      .ilike('code', input.couponCode)
      .maybeSingle();
    couponRow = (cData as CouponRow | null) ?? null;
    if (couponRow && ctx) {
      const { count } = await admin
        .from('coupon_redemptions')
        .select('id', { count: 'exact', head: true })
        .eq('coupon_id', couponRow.id)
        .eq('user_id', ctx.user.id)
        .in('status', ['held', 'redeemed']);
      userRedemptionCount = count ?? 0;
    }
  }

  const couponEval = evaluateCoupon({
    coupon: couponRow,
    requestedCode: input.couponCode,
    subtotalPaise,
    userRedemptionCount,
  });

  if (input.couponCode && !couponEval.applied) {
    throw new OrderServiceError(
      'INVALID_COUPON',
      couponEval.error ?? 'Invalid coupon code.',
      400,
    );
  }

  // 4. Shipping & GST adapters (explicitly zero/pending until client confirms!)
  const shippingQuote = calculateShippingQuote({
    fulfillmentType: input.fulfillmentType,
    subtotalAfterDiscountPaise: subtotalPaise - couponEval.discountPaise,
    pincode: input.shippingAddress.pincode,
  });

  const taxQuote = calculateTaxQuote({
    lines: lineSnapshots.map((l) => ({
      taxableAmountPaise: l.lineSubtotalPaise,
      verifiedGstRateBps: l.gstRateBps,
    })),
    placeOfSupplyState: input.shippingAddress.state,
    config: readSellerTaxConfigFromEnv(),
  });

  const totalPaise = computePayableTotalPaise({
    subtotalPaise,
    discountPaise: couponEval.discountPaise,
    shippingPaise: shippingQuote.shippingPaise,
    taxPaise: taxQuote.taxPaise,
  });

  const fulfillLocationId = await resolveDefaultFulfillLocationId();
  const orderNumber = generateOrderNumber();
  const billingSnapshot = input.billingSameAsShipping
    ? input.shippingAddress
    : input.billingAddress!;

  // 5. Insert order & item snapshots
  const { data: orderRow, error: orderErr } = await admin
    .from('orders')
    .insert({
      order_number: orderNumber,
      user_id: ctx?.user.id ?? null,
      guest_email: ctx ? null : input.email.toLowerCase(),
      guest_phone: ctx ? null : input.phone,
      coupon_id: couponEval.couponId,
      fulfill_location_id: fulfillLocationId,
      fulfillment_type: input.fulfillmentType,
      status: 'pending_payment',
      currency: 'INR',
      subtotal_paise: subtotalPaise,
      discount_paise: couponEval.discountPaise,
      shipping_paise: shippingQuote.shippingPaise,
      tax_paise: taxQuote.taxPaise,
      cgst_paise: taxQuote.cgstPaise,
      sgst_paise: taxQuote.sgstPaise,
      igst_paise: taxQuote.igstPaise,
      total_paise: totalPaise,
      shipping_address_snapshot: input.shippingAddress,
      billing_address_snapshot: billingSnapshot,
      place_of_supply_state: input.shippingAddress.state,
      idempotency_key: input.idempotencyKey,
      gift_note: input.giftNote || null,
    })
    .select('id, order_number, total_paise')
    .single();

  if (orderErr || !orderRow) {
    throw new OrderServiceError('INTERNAL', 'Could not create order record.', 500);
  }

  const orderId = orderRow.id as string;

  const { error: itemsErr } = await admin.from('order_items').insert(
    lineSnapshots.map((l) => ({
      order_id: orderId,
      variant_id: l.variantId,
      product_name_snapshot: l.productName,
      sku_snapshot: l.sku,
      color_snapshot: l.colorName,
      hsn_code_snapshot: l.hsnCode,
      gst_rate_bps_snapshot: l.gstRateBps,
      quantity: l.quantity,
      unit_price_paise: l.unitPricePaise,
      discount_paise: 0,
      tax_paise: 0,
      line_total_paise: l.lineSubtotalPaise,
    })),
  );

  if (itemsErr) {
    await admin.from('orders').delete().eq('id', orderId);
    throw new OrderServiceError('INTERNAL', 'Could not snapshot order items.', 500);
  }

  // 6. Atomic inventory reservations via Phase 3 RPCs (rollback all holds on failure!)
  const createdReservations: InventoryReservationRow[] = [];
  try {
    for (const l of lineSnapshots) {
      const res = await reserveInventoryForOrder(
        {
          orderId,
          variantId: l.variantId,
          storeLocationId: fulfillLocationId,
          quantity: l.quantity,
          ttlMinutes: 15,
        },
        ctx?.user.id,
      );
      createdReservations.push(res);
    }
  } catch {
    for (const res of createdReservations) {
      await releaseInventoryReservation(
        res.id,
        'released',
        'Checkout reservation rollback',
      ).catch(() => {});
    }
    await admin.from('orders').update({ status: 'cancelled' }).eq('id', orderId);
    throw new OrderServiceError(
      'OUT_OF_STOCK',
      'Insufficient inventory to reserve one or more sarees. Please review your bag.',
      409,
    );
  }

  // 7. Hold coupon redemption if applied
  if (couponEval.couponId) {
    await admin.from('coupon_redemptions').insert({
      coupon_id: couponEval.couponId,
      order_id: orderId,
      user_id: ctx?.user.id ?? null,
      guest_email: ctx ? null : input.email.toLowerCase(),
      discount_paise: couponEval.discountPaise,
      status: 'held',
    });
  }

  // 8. Create Razorpay Test Mode order server-side
  let rzpOrder: { id: string; amount: number; currency: 'INR'; status: string };
  try {
    rzpOrder = await createRazorpayOrder({
      amountPaise: totalPaise,
      receipt: orderNumber,
      notes: { rangoli_order_id: orderId, order_number: orderNumber },
    });
  } catch {
    for (const res of createdReservations) {
      await releaseInventoryReservation(
        res.id,
        'released',
        'Payment provider order creation failed',
      ).catch(() => {});
    }
    await admin.from('orders').update({ status: 'cancelled' }).eq('id', orderId);
    throw new OrderServiceError(
      'PAYMENT_ERROR',
      'Unable to initialize payment gateway right now. No amount was charged.',
      502,
    );
  }

  // 9. Record payment attempt
  await admin.from('payments').insert({
    order_id: orderId,
    provider: 'razorpay',
    provider_order_id: rzpOrder.id,
    status: 'created',
    amount_paise: totalPaise,
    currency: 'INR',
  });

  await writeAuditLog({
    actorId: ctx?.user.id ?? null,
    action: 'ORDER_CREATED',
    entityType: 'order',
    entityId: orderId,
    after: { orderNumber, totalPaise, razorpayOrderId: rzpOrder.id },
  });

  return {
    orderId,
    orderNumber,
    razorpayOrderId: rzpOrder.id,
    amountPaise: totalPaise,
    currency: 'INR',
    keyId: platform.razorpay.keyId,
    reused: false,
  };
}

/**
 * Idempotent payment finalization invoked ONLY after HMAC-SHA256 verification
 * (callback verify endpoint OR raw-body webhook handler OR cron reconciliation).
 */
export async function finalizeVerifiedPayment(params: {
  orderId?: string;
  providerOrderId: string;
  providerPaymentId: string;
  amountPaise: number;
  currency: string;
  method?: string | null;
  signatureVerified: boolean;
  meta?: Record<string, unknown>;
  actorId?: string | null;
}): Promise<{ ok: boolean; alreadyPaid: boolean; orderId: string }> {
  if (!params.signatureVerified) {
    throw new OrderServiceError('PAYMENT_ERROR', 'Unverified payment rejected.', 400);
  }
  if (params.currency !== 'INR') {
    throw new OrderServiceError('AMOUNT_MISMATCH', 'Currency mismatch.', 400);
  }

  const admin = createSupabaseServiceRoleClient();

  const { data: paymentRow } = await admin
    .from('payments')
    .select('*')
    .eq('provider_order_id', params.providerOrderId)
    .maybeSingle();

  if (!paymentRow) {
    throw new OrderServiceError('NOT_FOUND', 'Matching payment record not found.', 404);
  }

  const orderId = params.orderId ?? (paymentRow.order_id as string);
  if (orderId !== paymentRow.order_id) {
    throw new OrderServiceError('AMOUNT_MISMATCH', 'Order/payment reference mismatch.', 400);
  }

  if (Number(paymentRow.amount_paise) !== params.amountPaise) {
    await writeAuditLog({
      actorId: params.actorId ?? null,
      action: 'PAYMENT_AMOUNT_MISMATCH',
      entityType: 'order',
      entityId: orderId,
      after: {
        expectedPaise: Number(paymentRow.amount_paise),
        receivedPaise: params.amountPaise,
      },
    });
    throw new OrderServiceError(
      'AMOUNT_MISMATCH',
      'Payment amount does not match order total.',
      400,
    );
  }

  if (paymentRow.status === 'captured') {
    return { ok: true, alreadyPaid: true, orderId };
  }

  if (!canTransitionPayment(paymentRow.status as PaymentStatus, 'captured')) {
    return { ok: true, alreadyPaid: true, orderId };
  }

  const nowIso = new Date().toISOString();
  await admin
    .from('payments')
    .update({
      provider_payment_id: params.providerPaymentId,
      method: params.method ?? paymentRow.method,
      status: 'captured',
      signature_verified: true,
      verified_at: nowIso,
      raw_meta_sanitized: sanitizeProviderMeta(params.meta),
    })
    .eq('id', paymentRow.id);

  // Consume active inventory reservations -> immutable SALE_ONLINE ledger entry
  const { data: reservations } = await admin
    .from('inventory_reservations')
    .select('id, status')
    .eq('order_id', orderId)
    .eq('status', 'active');

  for (const res of reservations ?? []) {
    await consumeInventoryReservation(res.id as string, params.actorId ?? undefined);
  }

  // Assign provisional sequential invoice number if absent
  const { data: orderRow } = await admin
    .from('orders')
    .select('id, status, invoice_number')
    .eq('id', orderId)
    .single();

  const invoiceNumber =
    (orderRow?.invoice_number as string | null) ?? (await nextInvoiceNumber());

  await admin
    .from('orders')
    .update({
      status: canTransitionOrder(orderRow?.status, 'paid') ? 'paid' : orderRow?.status,
      invoice_number: invoiceNumber,
    })
    .eq('id', orderId);

  // Finalize coupon redemption
  await admin
    .from('coupon_redemptions')
    .update({ status: 'redeemed' })
    .eq('order_id', orderId)
    .eq('status', 'held');

  await writeAuditLog({
    actorId: params.actorId ?? null,
    action: 'PAYMENT_CAPTURED_AND_VERIFIED',
    entityType: 'order',
    entityId: orderId,
    before: { status: orderRow?.status },
    after: {
      status: 'paid',
      providerPaymentId: params.providerPaymentId,
      invoiceNumber,
    },
  });

  await admin.from('notifications').insert({
    channel: 'email',
    template: 'order_confirmed',
    recipient_ref: orderId,
    entity_type: 'order',
    entity_id: orderId,
    status: 'queued',
  });

  return { ok: true, alreadyPaid: false, orderId };
}

/**
 * Records a failed payment attempt WITHOUT releasing reservation before expires_at
 * so the customer can immediately retry UPI/Card inside the 15-minute window.
 */
export async function recordFailedPaymentAttempt(params: {
  providerOrderId: string;
  providerPaymentId?: string | null;
  reason?: string | null;
  meta?: Record<string, unknown>;
}) {
  const admin = createSupabaseServiceRoleClient();
  const { data: paymentRow } = await admin
    .from('payments')
    .select('id, order_id, status')
    .eq('provider_order_id', params.providerOrderId)
    .maybeSingle();

  if (!paymentRow) return;
  if (!canTransitionPayment(paymentRow.status as PaymentStatus, 'failed')) return;

  await admin
    .from('payments')
    .update({
      provider_payment_id: params.providerPaymentId ?? undefined,
      status: 'failed',
      failure_reason: params.reason?.slice(0, 240) ?? 'Payment failed',
      raw_meta_sanitized: sanitizeProviderMeta(params.meta),
    })
    .eq('id', paymentRow.id);

  await admin
    .from('orders')
    .update({ status: 'payment_failed' })
    .eq('id', paymentRow.order_id)
    .eq('status', 'pending_payment');
}

/**
 * Cancels an eligible order, releases active holds, and logs audit history.
 */
export async function cancelCustomerOrder(params: {
  orderId: string;
  reason: string;
}): Promise<{ ok: boolean; status: string }> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    throw new OrderServiceError('UNAUTHORIZED', 'Authentication required.', 401);
  }

  const admin = createSupabaseServiceRoleClient();
  const { data: orderRow } = await admin
    .from('orders')
    .select('id, user_id, status')
    .eq('id', params.orderId)
    .maybeSingle();

  if (!orderRow) {
    throw new OrderServiceError('NOT_FOUND', 'Order not found.', 404);
  }

  const isOwner = orderRow.user_id === ctx.user.id;
  const isAdmin = hasAnyRole(ctx.roles, ['admin', 'super_admin']);
  if (!isOwner && !isAdmin) {
    throw new OrderServiceError('FORBIDDEN', 'You do not own this order.', 403);
  }

  if (!canCancelOrder(orderRow.status)) {
    throw new OrderServiceError(
      'INVALID_STATE',
      `Orders in "${orderRow.status}" status cannot be cancelled online.`,
      409,
    );
  }

  const { data: activeRes } = await admin
    .from('inventory_reservations')
    .select('id')
    .eq('order_id', params.orderId)
    .eq('status', 'active');

  for (const res of activeRes ?? []) {
    await releaseInventoryReservation(
      res.id as string,
      'released',
      `Order cancelled: ${params.reason}`,
    );
  }

  await admin
    .from('coupon_redemptions')
    .update({ status: 'released' })
    .eq('order_id', params.orderId)
    .eq('status', 'held');

  await admin
    .from('orders')
    .update({ status: 'cancelled' })
    .eq('id', params.orderId);

  await writeAuditLog({
    actorId: ctx.user.id,
    action: 'ORDER_CANCELLED',
    entityType: 'order',
    entityId: params.orderId,
    before: { status: orderRow.status },
    after: { status: 'cancelled', reason: params.reason },
  });

  return { ok: true, status: 'cancelled' };
}

/**
 * Authorized admin/super_admin refund foundation via Razorpay API.
 */
export async function initiateOrderRefund(params: {
  orderId: string;
  paymentId: string;
  amountPaise: number;
  reason: string;
}) {
  const ctx = await getAuthenticatedContext();
  if (!ctx || !hasAnyRole(ctx.roles, ['admin', 'super_admin'])) {
    throw new OrderServiceError('FORBIDDEN', 'Admin authorization required.', 403);
  }

  const admin = createSupabaseServiceRoleClient();
  const { data: paymentRow } = await admin
    .from('payments')
    .select('*')
    .eq('id', params.paymentId)
    .eq('order_id', params.orderId)
    .maybeSingle();

  if (!paymentRow || !paymentRow.provider_payment_id) {
    throw new OrderServiceError('NOT_FOUND', 'Captured payment not found.', 404);
  }

  const check = validateRefundRequest({
    paymentStatus: paymentRow.status as PaymentStatus,
    capturedAmountPaise: Number(paymentRow.amount_paise),
    alreadyRefundedPaise: Number(paymentRow.refunded_paise),
    requestedAmountPaise: params.amountPaise,
  });

  if (!check.ok || !check.nextPaymentStatus) {
    throw new OrderServiceError('INVALID_STATE', check.error ?? 'Refund rejected.', 409);
  }

  const rzpRefund = await createRazorpayRefund({
    providerPaymentId: paymentRow.provider_payment_id as string,
    amountPaise: params.amountPaise,
    notes: { order_id: params.orderId, reason: params.reason.slice(0, 120) },
  });

  await admin.from('refunds').insert({
    payment_id: params.paymentId,
    order_id: params.orderId,
    provider_refund_id: rzpRefund.id,
    amount_paise: params.amountPaise,
    reason: params.reason,
    status: rzpRefund.status === 'processed' ? 'processed' : 'pending',
    initiated_by: ctx.user.id,
  });

  await admin
    .from('payments')
    .update({
      refunded_paise: Number(paymentRow.refunded_paise) + params.amountPaise,
      status: check.nextPaymentStatus,
    })
    .eq('id', params.paymentId);

  if (check.nextPaymentStatus === 'refunded') {
    await admin.from('orders').update({ status: 'refunded' }).eq('id', params.orderId);
  }

  await writeAuditLog({
    actorId: ctx.user.id,
    action: 'REFUND_INITIATED',
    entityType: 'order',
    entityId: params.orderId,
    after: {
      refundId: rzpRefund.id,
      amountPaise: params.amountPaise,
      nextPaymentStatus: check.nextPaymentStatus,
    },
  });

  return { ok: true, providerRefundId: rzpRefund.id, status: rzpRefund.status };
}

/**
 * Scheduled cron handler: checks Razorpay BEFORE releasing expired holds
 * so slow UPI captures completing at minute 14 are reconciled instead of falsely released!
 */
export async function releaseExpiredReservations(): Promise<{
  checked: number;
  released: number;
  reconciled: number;
}> {
  const admin = createSupabaseServiceRoleClient();
  const { data: expiredRows } = await admin
    .from('inventory_reservations')
    .select('id, order_id')
    .eq('status', 'active')
    .lt('expires_at', new Date().toISOString())
    .limit(50);

  let released = 0;
  let reconciled = 0;
  const rows = expiredRows ?? [];
  const rzpReady = getRazorpayConfigStatus().configured;

  for (const row of rows) {
    const orderId = row.order_id as string;
    let capturedFound = false;

    if (rzpReady) {
      const { data: pay } = await admin
        .from('payments')
        .select('provider_order_id, amount_paise')
        .eq('order_id', orderId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (pay?.provider_order_id) {
        try {
          const attempts = await fetchRazorpayOrderPayments(pay.provider_order_id as string);
          const captured = attempts.find((a) => a.status === 'captured');
          if (captured) {
            capturedFound = true;
            await finalizeVerifiedPayment({
              orderId,
              providerOrderId: pay.provider_order_id as string,
              providerPaymentId: captured.id,
              amountPaise: captured.amount,
              currency: captured.currency,
              method: captured.method,
              signatureVerified: true,
              meta: { source: 'cron_reconciliation' },
            });
            reconciled += 1;
          }
        } catch {
          // Skip releasing this reservation if provider check errored — retry next cron tick
          continue;
        }
      }
    }

    if (!capturedFound) {
      await releaseInventoryReservation(
        row.id as string,
        'expired',
        'Checkout reservation TTL expired',
      );
      released += 1;
    }
  }

  return { checked: rows.length, released, reconciled };
}

/**
 * Customer order history (RLS-enforced server client).
 */
export async function getCustomerOrders(): Promise<OrderRow[]> {
  const supabase = await createSupabaseServerClient();
  const ctx = await getAuthenticatedContext();
  if (!supabase || !ctx) return [];

  const { data } = await supabase
    .from('orders')
    .select('*')
    .eq('user_id', ctx.user.id)
    .order('placed_at', { ascending: false });

  return (data as OrderRow[] | null) ?? [];
}

/**
 * Single customer order detail (strict ownership or admin check — prevents IDOR!).
 */
export async function getCustomerOrderById(
  orderId: string,
): Promise<OrderWithDetails | null> {
  const supabase = await createSupabaseServerClient();
  const ctx = await getAuthenticatedContext();
  if (!supabase || !ctx) return null;

  const { data: order } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .maybeSingle();

  if (!order) return null;

  const isOwner = order.user_id === ctx.user.id;
  const isAdmin = hasAnyRole(ctx.roles, ['admin', 'super_admin']);
  if (!isOwner && !isAdmin) return null;

  const [itemsRes, paymentsRes, shipRes] = await Promise.all([
    supabase.from('order_items').select('*').eq('order_id', orderId),
    supabase
      .from('payments')
      .select(
        'id, order_id, provider, provider_order_id, provider_payment_id, method, status, amount_paise, refunded_paise, currency, signature_verified, verified_at, failure_reason, created_at, updated_at',
      )
      .eq('order_id', orderId)
      .order('created_at', { ascending: false }),
    supabase
      .from('shipment_events')
      .select('*')
      .eq('order_id', orderId)
      .order('occurred_at', { ascending: false }),
  ]);

  return {
    order: order as OrderRow,
    items: (itemsRes.data as OrderItemRow[] | null) ?? [],
    payments: (paymentsRes.data as PaymentRow[] | null) ?? [],
    shipments: (shipRes.data as ShipmentEventRow[] | null) ?? [],
  };
}
