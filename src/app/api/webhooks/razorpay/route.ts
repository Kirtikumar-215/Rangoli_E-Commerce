import { NextResponse } from 'next/server';
import { verifyRazorpayWebhookSignature } from '@/lib/integrations/razorpay';
import {
  finalizeVerifiedPayment,
  recordFailedPaymentAttempt,
} from '@/lib/orders/order-service';
import { createSupabaseServiceRoleClient } from '@/lib/supabase/service-role';

/**
 * Authoritative Razorpay Webhook Endpoint.
 * - Reads EXACT raw request body via `request.text()`.
 * - Verifies `x-razorpay-signature` with constant-time HMAC-SHA256.
 * - Deduplicates via `webhook_events.event_id` UNIQUE (`x-razorpay-event-id`).
 * - Returns 200 OK for duplicate/already-processed events to stop retry storms.
 */
export async function POST(request: Request) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    return NextResponse.json(
      { error: 'Webhook secret not configured.', code: 'CONFIG_REQUIRED' },
      { status: 503 },
    );
  }

  const signature = request.headers.get('x-razorpay-signature') ?? '';
  const eventId = request.headers.get('x-razorpay-event-id') ?? '';
  const rawBody = await request.text();

  const signatureValid = verifyRazorpayWebhookSignature({
    rawBody,
    signature,
    webhookSecret,
  });

  if (!signatureValid) {
    return NextResponse.json(
      { error: 'Invalid webhook signature.' },
      { status: 400 },
    );
  }

  if (!eventId) {
    return NextResponse.json(
      { error: 'Missing x-razorpay-event-id header.' },
      { status: 400 },
    );
  }

  let payload: {
    event?: string;
    payload?: {
      payment?: { entity?: Record<string, unknown> };
      order?: { entity?: Record<string, unknown> };
      refund?: { entity?: Record<string, unknown> };
    };
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Malformed JSON payload.' }, { status: 400 });
  }

  const eventType = payload.event ?? 'unknown';
  const admin = createSupabaseServiceRoleClient();

  // Deduplication check against UNIQUE event_id
  const { data: existingEvent } = await admin
    .from('webhook_events')
    .select('id, status, attempts')
    .eq('event_id', eventId)
    .maybeSingle();

  if (existingEvent) {
    if (existingEvent.status === 'processed') {
      return NextResponse.json({ ok: true, duplicate: true });
    }
    await admin
      .from('webhook_events')
      .update({ status: 'processing', attempts: Number(existingEvent.attempts) + 1 })
      .eq('id', existingEvent.id);
  } else {
    await admin.from('webhook_events').insert({
      provider: 'razorpay',
      event_id: eventId,
      event_type: eventType,
      signature_valid: true,
      status: 'processing',
      attempts: 1,
    });
  }

  try {
    const paymentEntity = payload.payload?.payment?.entity;
    const orderEntity = payload.payload?.order?.entity;
    const refundEntity = payload.payload?.refund?.entity;

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const providerOrderId = String(
        paymentEntity?.order_id ?? orderEntity?.id ?? '',
      );
      const providerPaymentId = String(paymentEntity?.id ?? '');
      const amountPaise = Number(paymentEntity?.amount ?? orderEntity?.amount ?? 0);
      const currency = String(paymentEntity?.currency ?? orderEntity?.currency ?? '');
      const method = paymentEntity?.method ? String(paymentEntity.method) : null;

      if (providerOrderId && providerPaymentId && amountPaise > 0) {
        await finalizeVerifiedPayment({
          providerOrderId,
          providerPaymentId,
          amountPaise,
          currency,
          method,
          signatureVerified: true,
          meta: paymentEntity,
        });
      }
    } else if (eventType === 'payment.failed') {
      const providerOrderId = String(paymentEntity?.order_id ?? '');
      if (providerOrderId) {
        await recordFailedPaymentAttempt({
          providerOrderId,
          providerPaymentId: paymentEntity?.id ? String(paymentEntity.id) : null,
          reason: paymentEntity?.error_description
            ? String(paymentEntity.error_description)
            : 'Payment failed',
          meta: paymentEntity,
        });
      }
    } else if (eventType === 'refund.processed' || eventType === 'refund.failed') {
      const providerRefundId = String(refundEntity?.id ?? '');
      if (providerRefundId) {
        await admin
          .from('refunds')
          .update({
            status: eventType === 'refund.processed' ? 'processed' : 'failed',
            processed_at:
              eventType === 'refund.processed' ? new Date().toISOString() : null,
          })
          .eq('provider_refund_id', providerRefundId);
      }
    }

    await admin
      .from('webhook_events')
      .update({ status: 'processed', processed_at: new Date().toISOString() })
      .eq('event_id', eventId);

    return NextResponse.json({ ok: true });
  } catch (err) {
    const summary = err instanceof Error ? err.message.slice(0, 200) : 'Processing failed';
    await admin
      .from('webhook_events')
      .update({ status: 'failed', error_summary: summary })
      .eq('event_id', eventId);

    // Return 500 so Razorpay retries transient failures cleanly
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
