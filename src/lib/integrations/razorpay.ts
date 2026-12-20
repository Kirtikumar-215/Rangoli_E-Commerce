import 'server-only';

import crypto from 'node:crypto';
import { z } from 'zod';

/**
 * Official Server-Side Razorpay Integration Adapter (REST + HMAC-SHA256).
 *
 * Security Invariants:
 * - Test Mode by default (`rzp_test_*`). Live keys (`rzp_live_*`) are BLOCKED unless
 *   explicitly authorized via `RAZORPAY_MODE=live` AND `RAZORPAY_ALLOW_LIVE=true`.
 * - Secret keys (`RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) NEVER leave the server
 *   and are NEVER logged.
 * - Constant-time `crypto.timingSafeEqual` verifies both checkout callback and raw-body
 *   webhook HMAC-SHA256 signatures.
 */

export interface RazorpayConfigStatus {
  configured: boolean;
  mode: 'test' | 'live' | 'blocked';
  keyId: string | null;
  webhookConfigured: boolean;
  missingVars: string[];
  reason: string | null;
}

export function getRazorpayConfigStatus(): RazorpayConfigStatus {
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() || null;
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || null;
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || null;
  const modeEnv = (process.env.RAZORPAY_MODE?.trim() || 'test').toLowerCase();
  const allowLive = process.env.RAZORPAY_ALLOW_LIVE === 'true';

  const missingVars: string[] = [];
  if (!keyId) missingVars.push('NEXT_PUBLIC_RAZORPAY_KEY_ID');
  if (!keySecret) missingVars.push('RAZORPAY_KEY_SECRET');
  if (!webhookSecret) missingVars.push('RAZORPAY_WEBHOOK_SECRET');

  if (!keyId || !keySecret) {
    return {
      configured: false,
      mode: 'test',
      keyId: null,
      webhookConfigured: Boolean(webhookSecret),
      missingVars,
      reason: 'Razorpay Test Mode credentials are not configured yet.',
    };
  }

  const isLiveKey = keyId.startsWith('rzp_live_');
  const isTestKey = keyId.startsWith('rzp_test_');

  if (isLiveKey && (modeEnv !== 'live' || !allowLive)) {
    return {
      configured: false,
      mode: 'blocked',
      keyId: null,
      webhookConfigured: Boolean(webhookSecret),
      missingVars: [],
      reason:
        'Live Razorpay keys are blocked in Phase 5. Use authorized rzp_test_ credentials.',
    };
  }

  if (!isTestKey && !isLiveKey) {
    return {
      configured: false,
      mode: 'blocked',
      keyId: null,
      webhookConfigured: Boolean(webhookSecret),
      missingVars: [],
      reason: 'Unrecognized Razorpay key prefix (expected rzp_test_).',
    };
  }

  return {
    configured: true,
    mode: isLiveKey ? 'live' : 'test',
    keyId,
    webhookConfigured: Boolean(webhookSecret),
    missingVars,
    reason: null,
  };
}

function timingSafeHexEqual(expectedHex: string, receivedHex: string): boolean {
  const a = Buffer.from(expectedHex.trim().toLowerCase(), 'utf8');
  const b = Buffer.from(receivedHex.trim().toLowerCase(), 'utf8');
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Verifies Razorpay Checkout callback signature:
 * HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, key_secret)
 */
export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  keySecret?: string;
}): boolean {
  const secret = params.keySecret ?? process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!secret || !params.razorpayOrderId || !params.razorpayPaymentId || !params.razorpaySignature) {
    return false;
  }
  const payload = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
  const expected = crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('hex');
  return timingSafeHexEqual(expected, params.razorpaySignature);
}

/**
 * Verifies Razorpay Webhook signature using the EXACT raw request body string.
 */
export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret?: string;
}): boolean {
  const secret = params.webhookSecret ?? process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!secret || !params.rawBody || !params.signature) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', secret)
    .update(params.rawBody, 'utf8')
    .digest('hex');
  return timingSafeHexEqual(expected, params.signature);
}

/**
 * Strips sensitive card/UPI/email/phone fields before storing metadata JSON in Postgres.
 */
export function sanitizeProviderMeta(
  entity: Record<string, unknown> | undefined | null,
): Record<string, unknown> {
  if (!entity || typeof entity !== 'object') return {};
  const allowedKeys = [
    'id',
    'entity',
    'amount',
    'currency',
    'status',
    'order_id',
    'method',
    'captured',
    'amount_refunded',
    'refund_status',
    'bank',
    'wallet',
    'error_code',
    'error_reason',
    'error_source',
    'error_step',
    'created_at',
  ] as const;

  const clean: Record<string, unknown> = {};
  for (const key of allowedKeys) {
    if (key in entity && entity[key] !== undefined) {
      clean[key] = entity[key];
    }
  }
  return clean;
}

const rzpOrderResponseSchema = z.object({
  id: z.string().min(1),
  amount: z.number().int().positive(),
  currency: z.literal('INR'),
  receipt: z.string().optional(),
  status: z.string(),
});

const rzpPaymentsListSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      status: z.string(),
      amount: z.number().int().nonnegative(),
      currency: z.string(),
      method: z.string().optional(),
    }),
  ),
});

const rzpRefundResponseSchema = z.object({
  id: z.string().min(1),
  payment_id: z.string().min(1),
  amount: z.number().int().positive(),
  status: z.string(),
});

function getRazorpayAuthHeader(): string {
  const status = getRazorpayConfigStatus();
  if (!status.configured || !status.keyId) {
    throw new Error(status.reason ?? 'Razorpay is not configured.');
  }
  const secret = process.env.RAZORPAY_KEY_SECRET!.trim();
  return `Basic ${Buffer.from(`${status.keyId}:${secret}`).toString('base64')}`;
}

export async function createRazorpayOrder(params: {
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ id: string; amount: number; currency: 'INR'; status: string }> {
  if (!Number.isInteger(params.amountPaise) || params.amountPaise <= 0) {
    throw new Error('INVALID_AMOUNT: Order amount must be positive integer paise');
  }

  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: getRazorpayAuthHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: 'INR',
      receipt: params.receipt.slice(0, 40),
      notes: params.notes,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    throw new Error(`RAZORPAY_ORDER_CREATE_FAILED: HTTP ${res.status}`);
  }

  const data = rzpOrderResponseSchema.parse(await res.json());
  return { id: data.id, amount: data.amount, currency: data.currency, status: data.status };
}

export async function fetchRazorpayOrderPayments(providerOrderId: string) {
  const res = await fetch(
    `https://api.razorpay.com/v1/orders/${encodeURIComponent(providerOrderId)}/payments`,
    {
      method: 'GET',
      headers: { Authorization: getRazorpayAuthHeader() },
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!res.ok) {
    throw new Error(`RAZORPAY_FETCH_PAYMENTS_FAILED: HTTP ${res.status}`);
  }
  return rzpPaymentsListSchema.parse(await res.json()).items;
}

export async function createRazorpayRefund(params: {
  providerPaymentId: string;
  amountPaise: number;
  notes?: Record<string, string>;
}) {
  const res = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(params.providerPaymentId)}/refund`,
    {
      method: 'POST',
      headers: {
        Authorization: getRazorpayAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: params.amountPaise,
        speed: 'normal',
        notes: params.notes,
      }),
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!res.ok) {
    throw new Error(`RAZORPAY_REFUND_FAILED: HTTP ${res.status}`);
  }
  return rzpRefundResponseSchema.parse(await res.json());
}
