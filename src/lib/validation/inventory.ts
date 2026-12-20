import { z } from 'zod';

export const movementTypeSchema = z.enum([
  'PURCHASE_IN',
  'SALE_ONLINE',
  'SALE_OFFLINE',
  'RETURN_ONLINE',
  'RETURN_OFFLINE',
  'DAMAGE_LOSS',
  'ADJUSTMENT_GAIN',
  'ADJUSTMENT_LOSS',
]);

export const recordMovementSchema = z
  .object({
    variantId: z.string().uuid(),
    storeLocationId: z.string().uuid(),
    movementType: movementTypeSchema,
    quantityDelta: z.number().int().refine((n) => n !== 0, 'Quantity cannot be zero'),
    reason: z.string().trim().max(500).optional(),
    externalBillRef: z.string().trim().max(100).optional(),
    referenceType: z.string().trim().max(60).optional(),
    referenceId: z.string().uuid().optional(),
  })
  .superRefine((val, ctx) => {
    const needsReason = ['ADJUSTMENT_GAIN', 'ADJUSTMENT_LOSS', 'DAMAGE_LOSS'].includes(
      val.movementType,
    );
    if (needsReason && (!val.reason || val.reason.length < 3)) {
      ctx.addIssue({
        code: 'custom',
        message: `A descriptive reason is required for ${val.movementType}`,
        path: ['reason'],
      });
    }
    const positiveTypes = [
      'PURCHASE_IN',
      'RETURN_ONLINE',
      'RETURN_OFFLINE',
      'ADJUSTMENT_GAIN',
    ];
    if (positiveTypes.includes(val.movementType) && val.quantityDelta < 0) {
      ctx.addIssue({
        code: 'custom',
        message: `${val.movementType} requires a positive quantity delta`,
        path: ['quantityDelta'],
      });
    }
    if (!positiveTypes.includes(val.movementType) && val.quantityDelta > 0) {
      ctx.addIssue({
        code: 'custom',
        message: `${val.movementType} requires a negative quantity delta`,
        path: ['quantityDelta'],
      });
    }
  });

export const reserveInventorySchema = z.object({
  orderId: z.string().uuid(),
  variantId: z.string().uuid(),
  storeLocationId: z.string().uuid(),
  quantity: z.number().int().min(1).max(20),
  ttlMinutes: z.number().int().min(5).max(60).default(15),
});

export const returnInspectionSchema = z.object({
  variantId: z.string().uuid(),
  storeLocationId: z.string().uuid(),
  quantity: z.number().int().min(1).max(50),
  outcome: z.enum(['passed_restock', 'damaged_no_restock']),
  channel: z.enum(['online', 'offline']),
  orderId: z.string().uuid().optional(),
  notes: z.string().trim().min(3, 'Document physical inspection findings').max(500),
});

export const transferStockSchema = z
  .object({
    variantId: z.string().uuid(),
    fromLocationId: z.string().uuid(),
    toLocationId: z.string().uuid(),
    quantity: z.number().int().min(1).max(500),
    reason: z.string().trim().min(3).max(300),
  })
  .refine((v) => v.fromLocationId !== v.toLocationId, {
    message: 'Source and destination locations must differ',
    path: ['toLocationId'],
  });
