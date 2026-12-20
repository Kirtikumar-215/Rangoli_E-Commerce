import type {
  CartRefItem,
  DataSourceMode,
  StorefrontProduct,
  StorefrontVariant,
  ValidatedCartLine,
  ValidatedCartSummary,
} from '@/types/catalog';

/**
 * Pure domain helpers for cart quantity enforcement & integer-paise totals.
 * Never relies on client-supplied prices, discounts, or availability!
 */

export function getMaxPurchasableQuantity(variant: StorefrontVariant): number {
  if (variant.availability === 'out_of_stock') return 0;
  if (variant.isUniquePiece) return 1;
  return Math.max(0, Math.min(variant.maxOrderQuantity, 20));
}

export function clampVariantQuantity(
  requested: number,
  variant: StorefrontVariant,
): { allowed: number; reason: string | null } {
  const max = getMaxPurchasableQuantity(variant);
  if (max === 0) {
    return { allowed: 0, reason: 'Currently out of stock' };
  }
  const normalized = Math.max(1, Math.floor(requested));
  if (normalized > max) {
    return {
      allowed: max,
      reason: variant.isUniquePiece
        ? 'One-of-one saree: maximum quantity is 1'
        : `Adjusted to available limit (${max})`,
    };
  }
  return { allowed: normalized, reason: null };
}

export function buildValidatedCartSummary(
  source: DataSourceMode,
  rawItems: CartRefItem[],
  products: StorefrontProduct[],
): ValidatedCartSummary {
  const productById = new Map(products.map((p) => [p.id, p]));
  const seenVariants = new Set<string>();
  const lines: ValidatedCartLine[] = [];

  for (const raw of rawItems) {
    if (seenVariants.has(raw.variantId)) continue;
    seenVariants.add(raw.variantId);

    const product = productById.get(raw.productId);
    if (!product) continue;

    const variant = product.variants.find((v) => v.id === raw.variantId);
    if (!variant) continue;

    const { allowed, reason } = clampVariantQuantity(raw.quantity, variant);
    const primaryImg =
      product.images.find((i) => i.variantId === variant.id) ??
      product.images.find((i) => i.isPrimary) ??
      product.images[0];

    const lineSubtotalPaise = variant.pricePaise * allowed;
    lines.push({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      variantId: variant.id,
      sku: variant.sku,
      colorName: variant.colorName,
      imageUrl: primaryImg?.url ?? '/images/products/sample-01-burgundy.jpg',
      imageAlt: primaryImg?.alt ?? product.name,
      unitPricePaise: variant.pricePaise,
      mrpPaise: variant.mrpPaise,
      requestedQuantity: raw.quantity,
      allowedQuantity: allowed,
      lineSubtotalPaise,
      isUniquePiece: variant.isUniquePiece,
      availability: variant.availability,
      isSamplePreview: product.isSamplePreview,
      adjustmentReason: reason,
    });
  }

  const subtotalPaise = lines.reduce((sum, l) => sum + l.lineSubtotalPaise, 0);
  const mrpTotalPaise = lines.reduce(
    (sum, l) => sum + l.mrpPaise * l.allowedQuantity,
    0,
  );
  const itemCount = lines.reduce((sum, l) => sum + l.allowedQuantity, 0);

  return {
    source,
    lines,
    subtotalPaise,
    mrpTotalPaise,
    savingsPaise: Math.max(0, mrpTotalPaise - subtotalPaise),
    itemCount,
    hasBlockedItems: lines.some((l) => l.allowedQuantity === 0),
    hasAdjustments: lines.some((l) => l.adjustmentReason !== null),
  };
}
