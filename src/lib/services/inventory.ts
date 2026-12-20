import 'server-only';

import { requireRole } from '@/lib/supabase/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createSupabaseServiceRoleClient } from '@/lib/supabase/service-role';
import { uuidSchema } from '@/lib/validation/catalog';
import {
  recordMovementSchema,
  reserveInventorySchema,
  returnInspectionSchema,
  transferStockSchema,
} from '@/lib/validation/inventory';
import type {
  InventoryReservationRow,
  PublicAvailability,
  StockMovementRow,
} from '@/types/database';

/**
 * Typed Server-Side Inventory RPC Service (Phase 3)
 * - Every mutating operation enforces server-side RBAC BEFORE invoking privileged service-role RPC.
 * - Actual stock invariants (non-negative, 1-of-1, row locking, ledger immutability) are
 *   independently enforced atomically inside PostgreSQL!
 */

export async function getPublicAvailability(
  rawVariantId: string,
): Promise<PublicAvailability | null> {
  const variantId = uuidSchema.parse(rawVariantId);
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc('get_public_availability', {
    p_variant_id: variantId,
  });

  if (error || !Array.isArray(data) || data.length === 0) return null;
  return data[0] as PublicAvailability;
}

export async function recordStockMovement(rawInput: unknown): Promise<StockMovementRow> {
  const ctx = await requireRole([
    'store_staff',
    'inventory_manager',
    'admin',
    'super_admin',
  ]);
  const input = recordMovementSchema.parse(rawInput);
  const adminClient = createSupabaseServiceRoleClient();

  const { data, error } = await adminClient.rpc('record_stock_movement', {
    p_variant_id: input.variantId,
    p_store_location_id: input.storeLocationId,
    p_movement_type: input.movementType,
    p_quantity_delta: input.quantityDelta,
    p_reason: input.reason ?? null,
    p_external_bill_ref: input.externalBillRef ?? null,
    p_reference_type: input.referenceType ?? null,
    p_reference_id: input.referenceId ?? null,
    p_actor_id: ctx.user.id,
  });

  if (error) {
    throw new Error(error.message);
  }
  return data as StockMovementRow;
}

export async function reserveInventoryForOrder(
  rawInput: unknown,
  actorId?: string,
): Promise<InventoryReservationRow> {
  const input = reserveInventorySchema.parse(rawInput);
  const adminClient = createSupabaseServiceRoleClient();

  const { data, error } = await adminClient.rpc('reserve_inventory_for_order', {
    p_order_id: input.orderId,
    p_variant_id: input.variantId,
    p_store_location_id: input.storeLocationId,
    p_quantity: input.quantity,
    p_ttl_minutes: input.ttlMinutes,
    p_actor_id: actorId ?? null,
  });

  if (error) throw new Error(error.message);
  return data as InventoryReservationRow;
}

export async function releaseInventoryReservation(
  rawReservationId: string,
  newStatus: 'released' | 'expired' = 'released',
  reason = 'Reservation released',
): Promise<InventoryReservationRow> {
  const reservationId = uuidSchema.parse(rawReservationId);
  const adminClient = createSupabaseServiceRoleClient();

  const { data, error } = await adminClient.rpc('release_inventory_reservation', {
    p_reservation_id: reservationId,
    p_new_status: newStatus,
    p_reason: reason,
  });

  if (error) throw new Error(error.message);
  return data as InventoryReservationRow;
}

export async function consumeInventoryReservation(
  rawReservationId: string,
  actorId?: string,
): Promise<StockMovementRow> {
  const reservationId = uuidSchema.parse(rawReservationId);
  const adminClient = createSupabaseServiceRoleClient();

  const { data, error } = await adminClient.rpc('consume_inventory_reservation', {
    p_reservation_id: reservationId,
    p_actor_id: actorId ?? null,
  });

  if (error) throw new Error(error.message);
  return data as StockMovementRow;
}

export async function processReturnInspection(
  rawInput: unknown,
): Promise<StockMovementRow> {
  const ctx = await requireRole(['inventory_manager', 'admin', 'super_admin']);
  const input = returnInspectionSchema.parse(rawInput);
  const adminClient = createSupabaseServiceRoleClient();

  const { data, error } = await adminClient.rpc('process_return_inspection', {
    p_variant_id: input.variantId,
    p_store_location_id: input.storeLocationId,
    p_quantity: input.quantity,
    p_outcome: input.outcome,
    p_channel: input.channel,
    p_order_id: input.orderId ?? null,
    p_notes: input.notes,
    p_actor_id: ctx.user.id,
  });

  if (error) throw new Error(error.message);
  return data as StockMovementRow;
}

export async function transferStock(rawInput: unknown): Promise<string> {
  const ctx = await requireRole(['inventory_manager', 'admin', 'super_admin']);
  const input = transferStockSchema.parse(rawInput);
  const adminClient = createSupabaseServiceRoleClient();

  const { data, error } = await adminClient.rpc('transfer_stock', {
    p_variant_id: input.variantId,
    p_from_location_id: input.fromLocationId,
    p_to_location_id: input.toLocationId,
    p_quantity: input.quantity,
    p_reason: input.reason,
    p_actor_id: ctx.user.id,
  });

  if (error) throw new Error(error.message);
  return data as string;
}
