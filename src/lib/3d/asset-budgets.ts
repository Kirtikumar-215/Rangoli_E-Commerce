/**
 * Approved RANGOLI 3D Asset Budgets (Phase 1 & Phase 6).
 * Enforced by both `scripts/validate-3d-assets.mjs` and `src/lib/3d/asset-validator.ts`.
 */
export const ASSET_BUDGETS = {
  desktop: {
    maxBytes: 8 * 1024 * 1024, // 8 MB target ceiling
    hardFailBytes: 10 * 1024 * 1024, // 10 MB hard failure
    maxTriangles: 80_000,
    maxDrawCalls: 8,
    maxTexturePx: 2048,
  },
  mobile: {
    maxBytes: 3.5 * 1024 * 1024, // 3.5 MB target ceiling
    hardFailBytes: 4.5 * 1024 * 1024, // 4.5 MB hard failure
    maxTriangles: 35_000,
    maxDrawCalls: 5,
    maxTexturePx: 1024,
  },
  posterMaxBytes: 120 * 1024, // 120 KB WebP/AVIF 2D fallback poster
} as const;

export type AssetLodTier = 'desktop' | 'mobile';

/**
 * Generates an immutable, cache-busted storage path matching Phase 1 ASSET_PIPELINE.md.
 * Example: catalog-3d/products/prod-uuid/v1/RNG-SLK-001-desktop.glb
 */
export function build3DAssetStoragePath(params: {
  productId: string;
  sku: string;
  version: number;
  kind: 'desktop' | 'mobile' | 'poster' | 'manifest';
}): string {
  const safeSku = params.sku.replace(/[^a-zA-Z0-9_-]/g, '-').toUpperCase();
  const safeVersion = Math.max(1, Math.floor(params.version));
  const ext =
    params.kind === 'poster' ? 'webp' : params.kind === 'manifest' ? 'json' : 'glb';
  const suffix = params.kind === 'manifest' ? 'manifest' : `${safeSku}-${params.kind}`;
  return `catalog-3d/products/${params.productId}/v${safeVersion}/${suffix}.${ext}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
