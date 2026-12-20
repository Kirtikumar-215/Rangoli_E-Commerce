import { describe, expect, it, vi, beforeEach } from 'vitest';
import { PREVIEW_STOREFRONT_PRODUCTS } from '@/constants/preview-catalog';
import {
  buildValidatedCartSummary,
  clampVariantQuantity,
  getMaxPurchasableQuantity,
} from '@/lib/commerce/cart-math';
import { mergeCartLines, mergeWishlistIds } from '@/lib/commerce/merge';

// Mock `server-only` so pure Node Vitest can import server modules cleanly
vi.mock('server-only', () => ({}));

// Mock auth context to simulate unauthenticated requests for security tests
vi.mock('@/lib/supabase/auth', () => ({
  getAuthenticatedContext: vi.fn().mockResolvedValue(null),
}));

import { queryCatalogue, getStorefrontProductBySlug } from '@/lib/commerce/catalog-adapter';
import { POST as revalidateCartPost } from '@/app/api/cart/revalidate/route';
import {
  mergeGuestCartAction,
  removeAuthenticatedCartItemAction,
  upsertAuthenticatedCartItemAction,
} from '@/app/actions/cart';
import {
  mergeGuestWishlistAction,
  toggleAuthenticatedWishlistAction,
} from '@/app/actions/wishlist';
import { useUiPreviewStore } from '@/lib/store';

describe('Phase 4 cart math & inventory guardrails', () => {
  const multiVariantProduct = PREVIEW_STOREFRONT_PRODUCTS.find((p) => p.id === 'sample-01')!;
  const uniqueProduct = PREVIEW_STOREFRONT_PRODUCTS.find((p) => p.id === 'sample-03')!;
  const soldOutProduct = PREVIEW_STOREFRONT_PRODUCTS.find((p) => p.id === 'sample-08')!;

  it('caps one-of-one sarees at 1 and blocks out-of-stock variants at 0', () => {
    const standardVariant = multiVariantProduct.variants[0]!;
    const uniqueVariant = uniqueProduct.variants[0]!;
    const soldOutVariant = soldOutProduct.variants[0]!;

    expect(getMaxPurchasableQuantity(standardVariant)).toBe(5);
    expect(getMaxPurchasableQuantity(uniqueVariant)).toBe(1);
    expect(getMaxPurchasableQuantity(soldOutVariant)).toBe(0);

    expect(clampVariantQuantity(4, uniqueVariant)).toEqual({
      allowed: 1,
      reason: 'One-of-one saree: maximum quantity is 1',
    });
    expect(clampVariantQuantity(1, soldOutVariant)).toEqual({
      allowed: 0,
      reason: 'Currently out of stock',
    });
  });

  it('computes authoritative server totals, savings, adjustments & blocks', () => {
    const summary = buildValidatedCartSummary(
      'preview',
      [
        {
          productId: multiVariantProduct.id,
          productSlug: multiVariantProduct.slug,
          variantId: multiVariantProduct.variants[0]!.id,
          quantity: 2,
        },
        {
          productId: uniqueProduct.id,
          productSlug: uniqueProduct.slug,
          variantId: uniqueProduct.variants[0]!.id,
          quantity: 3, // Attempted over-order on 1-of-1
        },
        {
          productId: soldOutProduct.id,
          productSlug: soldOutProduct.slug,
          variantId: soldOutProduct.variants[0]!.id,
          quantity: 1, // Attempted order on OOS
        },
      ],
      PREVIEW_STOREFRONT_PRODUCTS,
    );

    expect(summary.source).toBe('preview');
    expect(summary.lines).toHaveLength(3);
    expect(summary.hasAdjustments).toBe(true);
    expect(summary.hasBlockedItems).toBe(true);

    // 2 * 2450000 + 1 * 2890000 + 0 * 4200000 = 7790000 paise
    expect(summary.subtotalPaise).toBe(7790000);
    // 2 * 2850000 + 1 * 3200000 = 8900000 paise
    expect(summary.mrpTotalPaise).toBe(8900000);
    expect(summary.savingsPaise).toBe(1110000);
    expect(summary.itemCount).toBe(3);
  });

  it('deduplicates and clamps guest-to-authenticated cart & wishlist merges', () => {
    const mergedCart = mergeCartLines(
      [
        { productId: 'p1', productSlug: 's1', variantId: 'v-std', quantity: 2 },
        { productId: 'p2', productSlug: 's2', variantId: 'v-1of1', quantity: 1 },
      ],
      [
        { productId: 'p1', productSlug: 's1', variantId: 'v-std', quantity: 1 },
        { productId: 'p2', productSlug: 's2', variantId: 'v-1of1', quantity: 1 },
      ],
      { 'v-std': 5, 'v-1of1': 1 },
    );

    expect(mergedCart).toEqual([
      { productId: 'p1', productSlug: 's1', variantId: 'v-std', quantity: 3 },
      { productId: 'p2', productSlug: 's2', variantId: 'v-1of1', quantity: 1 },
    ]);

    expect(mergeWishlistIds(['a', 'b', 'c'], ['b', 'd'])).toEqual(['b', 'd', 'a', 'c']);
  });
});

describe('Phase 4 catalogue adapter (preview mode)', () => {
  it('filters by search (name + SKU), category, collection, fabric, availability & 3D', async () => {
    const bySku = await queryCatalogue({ q: 'SAMPLE-BRD-003-TEL-1OF1' });
    expect(bySku.source).toBe('preview');
    expect(bySku.items.map((p) => p.id)).toEqual(['sample-03']);

    const byCategory = await queryCatalogue({ category: 'designer' });
    expect(byCategory.items.map((p) => p.id).sort()).toEqual(['sample-04', 'sample-07']);

    const byCollection = await queryCatalogue({ collection: 'heirloom-edit' });
    expect(byCollection.items.length).toBeGreaterThanOrEqual(4);

    const byFabric = await queryCatalogue({ fabric: 'Cotton' });
    expect(byFabric.items.map((p) => p.id)).toEqual(['sample-05']);

    const byInStock = await queryCatalogue({ availability: 'in_stock', pageSize: 20 });
    expect(byInStock.items.some((p) => p.id === 'sample-08')).toBe(false);

    const by3d = await queryCatalogue({ has3d: true });
    expect(by3d.items.map((p) => p.id).sort()).toEqual(['sample-01', 'sample-03']);
  });

  it('sorts by price ascending/descending and paginates accurately', async () => {
    const asc = await queryCatalogue({ sort: 'price_asc', pageSize: 6, page: 1 });
    expect(asc.totalCount).toBe(8);
    expect(asc.totalPages).toBe(2);
    expect(asc.items).toHaveLength(6);
    expect(asc.items[0]!.id).toBe('sample-05'); // ₹8,500 cotton

    const page2 = await queryCatalogue({ sort: 'price_asc', pageSize: 6, page: 2 });
    expect(page2.items).toHaveLength(2);
    expect(page2.items[page2.items.length - 1]!.id).toBe('sample-08'); // ₹42,000 sold out bridal

    const detail = await getStorefrontProductBySlug('sample-peacock-teal-silk');
    expect(detail.product?.variants[0]?.isUniquePiece).toBe(true);
  });
});

describe('Phase 4 API validation & Server Action auth checks', () => {
  beforeEach(() => {
    useUiPreviewStore.setState({
      wishlistIds: [],
      cartItems: [],
      cartSummary: null,
      cartRevalidating: false,
      cartDrawerOpen: false,
      searchOpen: false,
      mobileMenuOpen: false,
      quickViewProductId: null,
    });
  });

  it('rejects malformed cart revalidation payloads and ignores client-injected prices', async () => {
    const badReq = new Request('http://localhost/api/cart/revalidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [{ productId: '', quantity: -5 }] }),
    });
    const badRes = await revalidateCartPost(badReq);
    expect(badRes.status).toBe(400);

    const tamperReq = new Request('http://localhost/api/cart/revalidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          {
            productId: 'sample-01',
            productSlug: 'sample-burgundy-zari-silk',
            variantId: 'var-01-burgundy',
            quantity: 1,
            pricePaise: 100, // Attempted client price tampering
            unitPricePaise: 100,
          },
        ],
      }),
    });
    const tamperRes = await revalidateCartPost(tamperReq);
    expect(tamperRes.status).toBe(200);
    const body = await tamperRes.json();
    expect(body.subtotalPaise).toBe(2450000); // Authoritative ₹24,500, NOT ₹1!
  });

  it('rejects unauthenticated cart and wishlist Server Actions', async () => {
    const uuid = '00000000-0000-4000-8000-000000000001';
    expect(
      (await upsertAuthenticatedCartItemAction({
        productId: uuid,
        productSlug: 'test',
        variantId: uuid,
        quantity: 1,
      })).ok,
    ).toBe(false);
    expect((await removeAuthenticatedCartItemAction(uuid)).ok).toBe(false);
    expect((await mergeGuestCartAction([])).ok).toBe(false);
    expect((await toggleAuthenticatedWishlistAction(uuid)).ok).toBe(false);
    expect((await mergeGuestWishlistAction([uuid])).ok).toBe(false);
  });

  it('persists guest cart item additions with max quantity cap inside Zustand store', () => {
    const store = useUiPreviewStore.getState();
    store.addCartItem(
      {
        productId: 'sample-03',
        productSlug: 'sample-peacock-teal-silk',
        variantId: 'var-03-teal',
        quantity: 2,
      },
      1,
    );
    expect(useUiPreviewStore.getState().cartItems[0]?.quantity).toBe(1);
    store.updateCartQuantity('var-03-teal', 4, 1);
    expect(useUiPreviewStore.getState().cartItems[0]?.quantity).toBe(1);
    store.removeCartItem('var-03-teal');
    expect(useUiPreviewStore.getState().cartItems).toHaveLength(0);
  });
});
