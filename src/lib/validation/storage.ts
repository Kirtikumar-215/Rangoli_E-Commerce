import { z } from 'zod';

export const STORAGE_BUCKETS = {
  productImages: {
    id: 'product-images',
    public: true,
    maxBytes: 10 * 1024 * 1024, // 10 MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] as const,
  },
  collectionImages: {
    id: 'collection-images',
    public: true,
    maxBytes: 10 * 1024 * 1024, // 10 MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] as const,
  },
  brandAssets: {
    id: 'brand-assets',
    public: true,
    maxBytes: 5 * 1024 * 1024, // 5 MB
    allowedMimeTypes: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/avif',
      'image/svg+xml',
    ] as const,
  },
  privateAdminAssets: {
    id: 'private-admin-assets',
    public: false,
    maxBytes: 25 * 1024 * 1024, // 25 MB
    allowedMimeTypes: ['application/pdf', 'text/csv', 'application/json'] as const,
  },
} as const;

export type StorageBucketKey = keyof typeof STORAGE_BUCKETS;

export const uploadValidationSchema = z
  .object({
    bucket: z.enum(['productImages', 'collectionImages', 'brandAssets', 'privateAdminAssets']),
    fileName: z
      .string()
      .trim()
      .min(1)
      .max(160)
      .refine((n) => !n.includes('..') && !n.includes('/') && !n.includes('\\'), {
        message: 'Invalid file name',
      }),
    mimeType: z.string().trim().min(3).max(100),
    sizeBytes: z.number().int().positive(),
  })
  .superRefine((val, ctx) => {
    const rule = STORAGE_BUCKETS[val.bucket];
    if (val.sizeBytes > rule.maxBytes) {
      ctx.addIssue({
        code: 'custom',
        message: `File exceeds ${Math.round(rule.maxBytes / (1024 * 1024))} MB limit for ${rule.id}`,
        path: ['sizeBytes'],
      });
    }
    if (!(rule.allowedMimeTypes as readonly string[]).includes(val.mimeType)) {
      ctx.addIssue({
        code: 'custom',
        message: `MIME type ${val.mimeType} is not allowed in ${rule.id}`,
        path: ['mimeType'],
      });
    }
  });

/**
 * Generates an immutable, cache-busting, traversal-safe storage object key.
 * Example: products/<uuid>/v1/<timestamp>-pallu.webp
 */
export function buildSafeStoragePath(params: {
  prefix: 'products' | 'collections' | 'brand' | 'admin';
  entityId: string;
  version: number;
  originalFileName: string;
}): string {
  const safeEntity = params.entityId.toLowerCase().replace(/[^a-z0-9-]/g, '');
  const extMatch = params.originalFileName.toLowerCase().match(/\.([a-z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : 'bin';
  const baseName = params.originalFileName
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  if (!safeEntity) {
    throw new Error('Invalid entityId for storage path');
  }
  const slug = baseName || 'asset';
  return `${params.prefix}/${safeEntity}/v${Math.max(1, Math.floor(params.version))}/${slug}.${ext}`;
}
