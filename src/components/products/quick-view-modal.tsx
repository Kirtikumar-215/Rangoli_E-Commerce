'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { Box, Heart, X } from 'lucide-react';
import { PREVIEW_STOREFRONT_PRODUCTS } from '@/constants/preview-catalog';
import { useUiPreviewStore } from '@/lib/store';
import { getMaxPurchasableQuantity } from '@/lib/commerce/cart-math';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { PriceDisplay } from '@/components/ui/price-display';

export function QuickViewModal() {
  const quickViewId = useUiPreviewStore((s) => s.quickViewProductId);
  const setQuickViewId = useUiPreviewStore((s) => s.setQuickViewProductId);
  const wishlistIds = useUiPreviewStore((s) => s.wishlistIds);
  const toggleWishlist = useUiPreviewStore((s) => s.toggleWishlist);
  const addCartItem = useUiPreviewStore((s) => s.addCartItem);
  const setCartDrawerOpen = useUiPreviewStore((s) => s.setCartDrawerOpen);

  const product =
    PREVIEW_STOREFRONT_PRODUCTS.find((p) => p.id === quickViewId) ?? null;
  const primaryVariant = product
    ? product.variants.find((v) => v.availability !== 'out_of_stock') ??
      product.variants[0]
    : null;
  const primaryImg = product
    ? product.images.find((i) => i.isPrimary) ?? product.images[0]
    : null;
  const isSaved = product ? wishlistIds.includes(product.id) : false;
  const maxQty = primaryVariant ? getMaxPurchasableQuantity(primaryVariant) : 0;
  const isOutOfStock = !primaryVariant || maxQty === 0;

  React.useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQuickViewId(null);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [product, setQuickViewId]);

  const handleAdd = () => {
    if (!product || !primaryVariant || isOutOfStock) return;
    addCartItem(
      {
        productId: product.id,
        productSlug: product.slug,
        variantId: primaryVariant.id,
        quantity: 1,
      },
      maxQty,
    );
    setQuickViewId(null);
    setCartDrawerOpen(true);
  };

  return (
    <AnimatePresence>
      {product ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-view-title"
          data-slot="quick-view-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
        >
          <motion.button
            type="button"
            aria-label="Close quick view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setQuickViewId(null)}
            className="absolute inset-0 bg-burgundy-deep/65"
          />
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative grid w-full max-w-3xl grid-cols-1 overflow-hidden border border-border-warm bg-ivory shadow-2xl sm:grid-cols-2"
          >
            <div className="relative aspect-[3/4] bg-beige">
              <Image
                src={primaryImg?.url ?? '/images/products/sample-01-burgundy.jpg'}
                alt={primaryImg?.alt ?? product.name}
                fill
                sizes="(max-width: 640px) 100vw, 400px"
                className="object-cover"
              />
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {product.isSamplePreview ? (
                      <Badge variant="neutral">Sample Preview</Badge>
                    ) : null}
                    {primaryVariant?.isUniquePiece ? (
                      <Badge variant="burgundy">1-of-1</Badge>
                    ) : null}
                    {product.has3D ? (
                      <Badge variant="gold">
                        <Box className="h-3 w-3" aria-hidden="true" />
                        3D Planned
                      </Badge>
                    ) : null}
                  </div>
                  <IconButton
                    label="Close quick view"
                    onClick={() => setQuickViewId(null)}
                    className="-mr-2 -mt-2"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </IconButton>
                </div>

                <div>
                  <p className="text-[0.68rem] uppercase tracking-[0.18em] text-gold-ink">
                    {product.categoryName}
                  </p>
                  <h2
                    id="quick-view-title"
                    className="mt-1 font-serif text-2xl leading-snug text-charcoal"
                  >
                    {product.name}
                  </h2>
                </div>

                {primaryVariant ? (
                  <PriceDisplay
                    pricePaise={primaryVariant.pricePaise}
                    mrpPaise={
                      primaryVariant.mrpPaise > primaryVariant.pricePaise
                        ? primaryVariant.mrpPaise
                        : undefined
                    }
                    size="lg"
                  />
                ) : null}

                <p className="text-sm leading-relaxed text-umber">
                  {product.description}
                </p>

                <dl className="space-y-1.5 border-t border-border-subtle pt-4 text-xs">
                  <div className="flex justify-between">
                    <dt className="uppercase tracking-[0.12em] text-umber">SKU</dt>
                    <dd className="font-mono text-charcoal">
                      {primaryVariant?.sku ?? '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="uppercase tracking-[0.12em] text-umber">Fabric</dt>
                    <dd className="text-charcoal">{product.fabric}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="uppercase tracking-[0.12em] text-umber">Tone</dt>
                    <dd className="text-charcoal">
                      {primaryVariant?.colorName ?? '—'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 space-y-2.5">
                <div className="flex gap-2">
                  <Button
                    variant="primary"
                    fullWidth
                    disabled={isOutOfStock}
                    onClick={handleAdd}
                  >
                    {isOutOfStock ? 'Out of Stock' : 'Add to Shopping Bag'}
                  </Button>
                  <IconButton
                    label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                    aria-pressed={isSaved}
                    onClick={() => toggleWishlist(product.id)}
                    className="border border-border-warm bg-white"
                  >
                    <Heart
                      className={
                        isSaved ? 'h-4 w-4 fill-burgundy text-burgundy' : 'h-4 w-4'
                      }
                      aria-hidden="true"
                    />
                  </IconButton>
                </div>
                <Link
                  href={`/product/${product.slug}`}
                  onClick={() => setQuickViewId(null)}
                  className="inline-flex min-h-[40px] w-full items-center justify-center border-b border-border-warm text-[0.7rem] font-medium uppercase tracking-[0.16em] text-burgundy hover:border-burgundy"
                >
                  View Full Details &amp; Variants
                </Link>
                <p className="text-[0.68rem] text-umber">
                  Preview catalogue only — payments &amp; orders launch in Phase 5.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
