import crypto from 'node:crypto';
import type { OrderStatus, PaymentStatus, RefundStatus } from '@/types/database';

/**
 * Authoritative order, payment, and refund transition guards.
 * Strictly mirrors Phase 3 PostgreSQL enums and reconciliation invariants.
 */

export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending_payment: ['paid', 'payment_failed', 'cancelled'],
  payment_failed: ['pending_payment', 'paid', 'cancelled'],
  paid: ['confirmed', 'cancelled', 'refunded'],
  confirmed: ['packed', 'cancelled', 'refunded'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered', 'return_requested'],
  delivered: ['return_requested'],
  cancelled: ['refunded'],
  return_requested: ['returned', 'delivered'],
  returned: ['refunded'],
  refunded: [],
};

export const CANCELLABLE_ORDER_STATUSES: readonly OrderStatus[] = [
  'pending_payment',
  'payment_failed',
  'paid',
  'confirmed',
];

export const PAYMENT_TRANSITIONS: Record<PaymentStatus, readonly PaymentStatus[]> = {
  created: ['authorized', 'captured', 'failed'],
  authorized: ['captured', 'failed', 'refunded', 'partially_refunded'],
  // Reconciliation-safe: once captured, a payment NEVER regresses to created/failed!
  captured: ['partially_refunded', 'refunded'],
  // Late UPI capture may legally arrive after an earlier failed attempt
  failed: ['authorized', 'captured'],
  partially_refunded: ['partially_refunded', 'refunded'],
  refunded: [],
};

export const REFUND_TRANSITIONS: Record<RefundStatus, readonly RefundStatus[]> = {
  pending: ['processed', 'failed'],
  processed: [],
  failed: [],
};

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return true;
  return ORDER_TRANSITIONS[from].includes(to);
}

export function canCancelOrder(status: OrderStatus): boolean {
  return CANCELLABLE_ORDER_STATUSES.includes(status);
}

export function canTransitionPayment(from: PaymentStatus, to: PaymentStatus): boolean {
  if (from === to) return true;
  return PAYMENT_TRANSITIONS[from].includes(to);
}

export function canTransitionRefund(from: RefundStatus, to: RefundStatus): boolean {
  if (from === to) return true;
  return REFUND_TRANSITIONS[from].includes(to);
}

export function validateRefundRequest(params: {
  paymentStatus: PaymentStatus;
  capturedAmountPaise: number;
  alreadyRefundedPaise: number;
  requestedAmountPaise: number;
}): { ok: boolean; error?: string; nextPaymentStatus?: PaymentStatus } {
  const { paymentStatus, capturedAmountPaise, alreadyRefundedPaise, requestedAmountPaise } =
    params;

  if (paymentStatus !== 'captured' && paymentStatus !== 'partially_refunded') {
    return {
      ok: false,
      error: `Cannot refund a payment in "${paymentStatus}" state`,
    };
  }
  if (!Number.isInteger(requestedAmountPaise) || requestedAmountPaise <= 0) {
    return { ok: false, error: 'Refund amount must be a positive integer in paise' };
  }
  const remaining = capturedAmountPaise - alreadyRefundedPaise;
  if (requestedAmountPaise > remaining) {
    return {
      ok: false,
      error: `Refund exceeds remaining refundable balance (${remaining} paise)`,
    };
  }

  const totalRefundedAfter = alreadyRefundedPaise + requestedAmountPaise;
  return {
    ok: true,
    nextPaymentStatus:
      totalRefundedAfter === capturedAmountPaise ? 'refunded' : 'partially_refunded',
  };
}

/**
 * Generates collision-resistant human-readable order number (unique constraint in DB).
 * Example: RNG-20261219-A4F9C2
 */
export function generateOrderNumber(now = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `RNG-${y}${m}${d}-${rand}`;
}

/**
 * Indian financial-year label (April–March).
 * Example: 2026-12-19 -> "FY26-27"
 */
export function getIndianFinancialYearLabel(now = new Date()): string {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;
  const startYear = month >= 4 ? year : year - 1;
  const endYear = startYear + 1;
  return `FY${String(startYear).slice(-2)}-${String(endYear).slice(-2)}`;
}

export function formatInvoiceNumber(fyLabel: string, seq: number): string {
  return `RNG/${fyLabel}/${String(seq).padStart(5, '0')}`;
}
