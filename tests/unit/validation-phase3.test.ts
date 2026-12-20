import { describe, expect, it } from 'vitest';
import { registerSchema, updateProfileSchema } from '@/lib/validation/auth';
import {
  recordMovementSchema,
  transferStockSchema,
} from '@/lib/validation/inventory';
import {
  buildSafeStoragePath,
  uploadValidationSchema,
} from '@/lib/validation/storage';
import { getSupabasePublicConfig, isSupabaseConfigured } from '@/lib/env';

describe('Phase 3 Zod validation, env & storage path safety', () => {
  it('returns null config cleanly when Supabase env vars are absent', () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    expect(isSupabaseConfigured()).toBe(false);
    expect(getSupabasePublicConfig()).toBeNull();
  });

  it('validates registration password strength and DPDP consent', () => {
    expect(
      registerSchema.safeParse({
        fullName: 'Test Buyer',
        email: 'buyer@example.com',
        password: 'short',
        privacyConsent: true,
      }).success,
    ).toBe(false);

    expect(
      registerSchema.safeParse({
        fullName: 'Test Buyer',
        email: 'buyer@example.com',
        password: 'StrongPassword#2026',
        privacyConsent: false,
      }).success,
    ).toBe(false);

    expect(
      registerSchema.safeParse({
        fullName: 'Test Buyer',
        email: 'buyer@example.com',
        password: 'StrongPassword#2026',
        privacyConsent: true,
      }).success,
    ).toBe(true);
  });

  it('validates Indian mobile numbers in profile updates', () => {
    expect(
      updateProfileSchema.safeParse({ fullName: 'Asha', phone: '+919876543210' }).success,
    ).toBe(true);
    expect(
      updateProfileSchema.safeParse({ fullName: 'Asha', phone: '12345' }).success,
    ).toBe(false);
  });

  it('enforces sign & reason rules on stock movement validation', () => {
    const id = '11111111-1111-4111-8111-111111111111';
    expect(
      recordMovementSchema.safeParse({
        variantId: id,
        storeLocationId: id,
        movementType: 'ADJUSTMENT_LOSS',
        quantityDelta: -1,
      }).success,
    ).toBe(false);

    expect(
      recordMovementSchema.safeParse({
        variantId: id,
        storeLocationId: id,
        movementType: 'PURCHASE_IN',
        quantityDelta: -2,
      }).success,
    ).toBe(false);

    expect(
      transferStockSchema.safeParse({
        variantId: id,
        fromLocationId: id,
        toLocationId: id,
        quantity: 1,
        reason: 'Same location test',
      }).success,
    ).toBe(false);
  });

  it('enforces MIME, byte limits, and traversal protection for Storage uploads', () => {
    expect(
      uploadValidationSchema.safeParse({
        bucket: 'productImages',
        fileName: '../evil.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 1024,
      }).success,
    ).toBe(false);

    expect(
      uploadValidationSchema.safeParse({
        bucket: 'productImages',
        fileName: 'script.svg',
        mimeType: 'image/svg+xml',
        sizeBytes: 1024,
      }).success,
    ).toBe(false);

    expect(
      uploadValidationSchema.safeParse({
        bucket: 'productImages',
        fileName: 'huge.webp',
        mimeType: 'image/webp',
        sizeBytes: 15 * 1024 * 1024,
      }).success,
    ).toBe(false);

    expect(
      uploadValidationSchema.safeParse({
        bucket: 'privateAdminAssets',
        fileName: 'invoice-001.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 250_000,
      }).success,
    ).toBe(true);

    expect(
      buildSafeStoragePath({
        prefix: 'products',
        entityId: 'SKU-001!',
        version: 2,
        originalFileName: 'Pallu Close Up!!.WEBP',
      }),
    ).toBe('products/sku-001/v2/pallu-close-up.webp');
  });
});
