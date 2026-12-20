import type { CartRefItem } from '@/types/catalog';

/**
 * Merges guest cart lines into authenticated cart lines without duplicating variants.
 * Sums quantities for matching variantIds, clamped strictly by optional per-variant max cap.
 */
export function mergeCartLines(
  guestItems: CartRefItem[],
  authItems: CartRefItem[],
  maxByVariantId?: Record<string, number>,
): CartRefItem[] {
  const merged = new Map<string, CartRefItem>();

  for (const item of [...authItems, ...guestItems]) {
    if (item.quantity <= 0) continue;
    const cap = maxByVariantId?.[item.variantId];
    const existing = merged.get(item.variantId);
    if (existing) {
      const nextQty = existing.quantity + item.quantity;
      merged.set(item.variantId, {
        ...existing,
        quantity: cap !== undefined ? Math.min(nextQty, Math.max(0, cap)) : Math.min(nextQty, 20),
      });
    } else {
      merged.set(item.variantId, {
        ...item,
        quantity:
          cap !== undefined
            ? Math.min(item.quantity, Math.max(0, cap))
            : Math.min(item.quantity, 20),
      });
    }
  }

  return Array.from(merged.values()).filter((i) => i.quantity > 0);
}

/**
 * Merges guest wishlist IDs into authenticated wishlist IDs without duplicates.
 */
export function mergeWishlistIds(guestIds: string[], authIds: string[]): string[] {
  return Array.from(new Set([...authIds, ...guestIds].filter(Boolean)));
}
