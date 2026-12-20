'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Box,
  ChevronDown,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
} from 'lucide-react';
import type { StorefrontProduct } from '@/types/catalog';
import { useUiPreviewStore } from '@/lib/store';
import { getMaxPurchasableQuantity } from '@/lib/commerce/cart-math';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { PriceDisplay } from '@/components/ui/price-display';
import { ProductGallery } from '@/components/products/product-gallery';
import { Progressive3DViewer } from '@/components/3d/progressive-3d-viewer';
import { resolveProduct3DAsset } from '@/lib/3d/asset-registry';
import { cn } from '@/lib/utils';

export interface ProductDetailClientProps {
  product: StorefrontProduct;
}

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const defaultVariant =
    product.variants.find((v) => v.availability !== 'out_of_stock') ??
    product.variants[0];

  const [selectedVariantId, setSelectedVariantId] = React.useState(
    defaultVariant?.id ?? '',
  );
  const [activeImageId, setActiveImageId] = React.useState(
    product.images.find((i) => i.variantId === defaultVariant?.id)?.id ??
      product.images.find((i) => i.isPrimary)?.id ??
      product.images[0]?.id ??
      null,
  );
  const [quantity, setQuantity] = React.useState(1);
  const [openAccordion, setOpenAccordion] = React.useState<'specs' | 'care' | 'delivery'>(
    'specs',
  );
  const [addedNotice, setAddedNotice] = React.useState(false);

  const wishlistIds = useUiPreviewStore((s) => s.wishlistIds);
  const toggleWishlist = useUiPreviewStore((s) => s.toggleWishlist);
  const addCartItem = useUiPreviewStore((s) => s.addCartItem);
  const setCartDrawerOpen = useUiPreviewStore((s) => s.setCartDrawerOpen);

  const asset3D = resolveProduct3DAsset(product);
  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? defaultVariant;

  const isSaved = wishlistIds.includes(product.id);
  const maxQty = selectedVariant ? getMaxPurchasableQuantity(selectedVariant) : 0;
  const isOutOfStock = !selectedVariant || maxQty === 0;
  const effectiveQty = isOutOfStock ? 0 : Math.min(Math.max(1, quantity), maxQty);

  const handleVariantSelect = (variantId: string) => {
    setSelectedVariantId(variantId);
    setQuantity(1);
    setAddedNotice(false);
    const matchingImage = product.images.find((i) => i.variantId === variantId);
    if (matchingImage) {
      setActiveImageId(matchingImage.id);
    }
  };

  const handleAddToCart = () => {
    if (!selectedVariant || isOutOfStock) return;
    addCartItem(
      {
        productId: product.id,
        productSlug: product.slug,
        variantId: selectedVariant.id,
        quantity: effectiveQty,
      },
      maxQty,
    );
    setAddedNotice(true);
    setCartDrawerOpen(true);
  };

  const hasDiscount =
    selectedVariant && selectedVariant.mrpPaise > selectedVariant.pricePaise;

  const specRows: Array<{ label: string; value: string }> = [
    { label: 'SKU', value: selectedVariant?.sku ?? 'Unavailable' },
    { label: 'Fabric', value: product.fabric },
    ...(product.weaveType ? [{ label: 'Weave', value: product.weaveType }] : []),
    ...(product.workType ? [{ label: 'Work / Craft', value: product.workType }] : []),
    ...(product.occasion ? [{ label: 'Occasion', value: product.occasion }] : []),
    ...(product.originRegion ? [{ label: 'Origin', value: product.originRegion }] : []),
    ...(product.lengthMeters
      ? [{ label: 'Length', value: `${product.lengthMeters} m` }]
      : []),
    {
      label: 'Blouse Piece',
      value: product.blouseIncluded
        ? product.blouseNotes || 'Included (unstitched)'
        : 'Not included',
    },
    ...(product.hsnCode ? [{ label: 'HSN Code', value: product.hsnCode }] : []),
  ];

  return (
    <div className="space-y-12 pb-20 lg:pb-0">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left: Gallery + Optional Progressive 3D Slot */}
        <div className="space-y-8 lg:col-span-7">
          <ProductGallery
            images={product.images}
            productName={product.name}
            activeImageId={activeImageId}
            onSelectImage={setActiveImageId}
          />

          {asset3D ? (
            <div className="space-y-3 border border-border-warm bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-burgundy">
                  <Box className="h-4 w-4" aria-hidden="true" />
                  <p className="text-[0.7rem] font-medium uppercase tracking-[0.18em]">
                    Progressive 3D Inspection
                  </p>
                </div>
                <Badge variant={asset3D.status === 'ready' ? 'gold' : 'subtle'}>
                  {asset3D.status === 'ready'
                    ? 'Interactive GLB Ready'
                    : 'Awaiting Client GLB'}
                </Badge>
              </div>
              <Progressive3DViewer
                posterSrc={asset3D.posterUrl}
                posterAlt={asset3D.posterAlt}
                modelUrl={asset3D.desktopUrl ?? undefined}
                mobileModelUrl={asset3D.mobileUrl ?? undefined}
              />
              <p className="text-xs leading-relaxed text-umber">{asset3D.notes}</p>
            </div>
          ) : null}
        </div>

        {/* Right: Purchase Panel */}
        <div className="space-y-6 lg:col-span-5">
          <div className="flex flex-wrap gap-2">
            {product.isSamplePreview ? (
              <Badge variant="neutral">Sample Preview Data</Badge>
            ) : null}
            {selectedVariant?.isUniquePiece ? (
              <Badge variant="burgundy">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                One-of-a-Kind · Max Qty 1
              </Badge>
            ) : null}
            {product.has3D ? (
              <Badge variant="gold">
                <Box className="h-3 w-3" aria-hidden="true" />
                3D Ready
              </Badge>
            ) : null}
          </div>

          <div className="space-y-2">
            <Link
              href={`/shop?category=${encodeURIComponent(product.categorySlug)}`}
              className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-gold-ink hover:text-burgundy"
            >
              {product.categoryName}
            </Link>
            <h1 className="font-serif text-3xl leading-tight text-charcoal sm:text-4xl">
              {product.name}
            </h1>
            {selectedVariant ? (
              <p className="text-xs tracking-[0.08em] text-umber">
                SKU: <span className="font-mono text-charcoal">{selectedVariant.sku}</span>
              </p>
            ) : null}
          </div>

          {selectedVariant ? (
            <div className="space-y-1.5">
              <PriceDisplay
                pricePaise={selectedVariant.pricePaise}
                mrpPaise={hasDiscount ? selectedVariant.mrpPaise : undefined}
                size="lg"
              />
              <p className="text-[0.7rem] text-umber">
                {product.isSamplePreview
                  ? 'Illustrative INR price — final GST breakdown connects in Phase 5.'
                  : 'Inclusive of applicable taxes (exact GST computed at checkout in Phase 5).'}
              </p>
            </div>
          ) : null}

          <p className="text-sm leading-relaxed text-umber">{product.description}</p>

          {/* Availability Status */}
          {selectedVariant ? (
            <div className="flex flex-wrap items-center gap-3 border-y border-border-subtle py-4 text-xs">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 font-medium uppercase tracking-[0.14em]',
                  selectedVariant.availability === 'out_of_stock'
                    ? 'text-burgundy'
                    : selectedVariant.availability === 'low_stock'
                      ? 'text-gold-ink'
                      : 'text-charcoal',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-2 w-2 rounded-full',
                    selectedVariant.availability === 'out_of_stock'
                      ? 'bg-burgundy'
                      : selectedVariant.availability === 'low_stock'
                        ? 'bg-gold'
                        : 'bg-emerald-700',
                  )}
                />
                {selectedVariant.availability === 'out_of_stock'
                  ? 'Out of Stock'
                  : selectedVariant.availability === 'low_stock'
                    ? selectedVariant.isUniquePiece
                      ? 'Only 1 Piece Available'
                      : 'Low Stock'
                    : 'In Stock'}
              </span>

              {selectedVariant.inStoreAvailable ? (
                <span className="inline-flex items-center gap-1.5 text-umber">
                  <Store className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
                  Store viewing flagged (confirm in Phase 5)
                </span>
              ) : null}
            </div>
          ) : null}

          {/* Variant Selector */}
          {product.variants.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium uppercase tracking-[0.14em] text-charcoal">
                  Colour / Variant
                </span>
                <span className="text-umber">
                  {selectedVariant?.colorName}
                  {selectedVariant?.finishLabel ? ` · ${selectedVariant.finishLabel}` : ''}
                </span>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {product.variants.map((variant) => {
                  const selected = variant.id === selectedVariant?.id;
                  const oos = variant.availability === 'out_of_stock';
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => handleVariantSelect(variant.id)}
                      aria-pressed={selected}
                      className={cn(
                        'flex min-h-[44px] items-center gap-2.5 border px-3 py-2 text-left text-xs transition-colors cursor-pointer',
                        selected
                          ? 'border-burgundy bg-burgundy/5 text-charcoal'
                          : 'border-border-warm bg-white text-umber hover:border-burgundy/50',
                        oos && 'opacity-65',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 border border-charcoal/25"
                        style={{ backgroundColor: variant.colorHex }}
                      />
                      <span className="flex flex-col leading-tight">
                        <span className="font-medium text-charcoal">
                          {variant.colorName}
                        </span>
                        <span className="text-[0.65rem] text-umber">
                          {oos
                            ? 'Sold Out'
                            : variant.isUniquePiece
                              ? '1-of-1'
                              : variant.finishLabel || variant.sku}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Quantity & Actions */}
          <div className="space-y-4 pt-1">
            {!isOutOfStock ? (
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-medium uppercase tracking-[0.14em] text-charcoal">
                  Quantity
                </span>
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center border border-border-warm bg-white">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      disabled={effectiveQty <= 1}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="flex h-11 w-11 items-center justify-center text-charcoal transition-colors hover:bg-beige disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span
                      data-testid="pdp-quantity"
                      aria-live="polite"
                      className="tabular-price flex w-10 items-center justify-center text-sm font-medium text-charcoal"
                    >
                      {effectiveQty}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={effectiveQty >= maxQty}
                      onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                      className="flex h-11 w-11 items-center justify-center text-charcoal transition-colors hover:bg-beige disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <span className="text-xs text-umber">
                    {selectedVariant?.isUniquePiece
                      ? 'Unique piece · max 1'
                      : `Max ${maxQty} per order`}
                  </span>
                </div>
              </div>
            ) : (
              <div className="border border-burgundy/25 bg-burgundy/5 p-3.5 text-xs text-burgundy">
                This saree is currently unavailable and cannot be added to the shopping bag.
              </div>
            )}

            <div className="flex gap-2.5">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                disabled={isOutOfStock}
                onClick={handleAddToCart}
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isOutOfStock
                    ? 'Out of Stock'
                    : addedNotice
                      ? 'Added to Bag'
                      : 'Add to Shopping Bag'}
                </span>
              </Button>
              <IconButton
                label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                aria-pressed={isSaved}
                onClick={() => toggleWishlist(product.id)}
                className="h-12 w-12 shrink-0 border border-border-warm bg-white"
              >
                <Heart
                  className={cn(
                    'h-5 w-5',
                    isSaved && 'fill-burgundy text-burgundy',
                  )}
                  aria-hidden="true"
                />
              </IconButton>
            </div>

            {selectedVariant?.isUniquePiece && !isOutOfStock ? (
              <p className="text-xs text-umber">
                Because this is a one-of-one weave, quantities greater than 1 are disabled
                here and enforced again server-side.
              </p>
            ) : null}
          </div>

          {/* Delivery Placeholder (Honest & Clearly Labelled) */}
          <div className="flex items-start gap-3 border border-border-warm bg-beige/40 p-4 text-xs leading-relaxed text-umber">
            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-gold-ink" aria-hidden="true" />
            <div>
              <p className="font-medium uppercase tracking-[0.14em] text-charcoal">
                Delivery Estimate (Placeholder — Pending Client Policy)
              </p>
              <p className="mt-1">
                Pan-India courier serviceability, dispatch timelines, COD eligibility, and
                return window rules connect once approved by the client (Phase 5).
              </p>
            </div>
          </div>

          {/* Attribute Accordions */}
          <div className="divide-y divide-border-subtle border-y border-border-subtle">
            <div>
              <button
                type="button"
                aria-expanded={openAccordion === 'specs'}
                onClick={() => setOpenAccordion('specs')}
                className="flex min-h-[52px] w-full items-center justify-between text-left text-xs font-medium uppercase tracking-[0.16em] text-charcoal cursor-pointer"
              >
                <span>Textile &amp; SKU Details</span>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 transition-transform',
                    openAccordion === 'specs' && 'rotate-180',
                  )}
                  aria-hidden="true"
                />
              </button>
              {openAccordion === 'specs' ? (
                <dl className="grid grid-cols-1 gap-2.5 pb-5 text-xs sm:grid-cols-2">
                  {specRows.map((row) => (
                    <div key={row.label} className="border border-border-subtle bg-white p-3">
                      <dt className="text-[0.65rem] uppercase tracking-[0.14em] text-gold-ink">
                        {row.label}
                      </dt>
                      <dd className="mt-1 text-charcoal">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>

            <div>
              <button
                type="button"
                aria-expanded={openAccordion === 'care'}
                onClick={() => setOpenAccordion('care')}
                className="flex min-h-[52px] w-full items-center justify-between text-left text-xs font-medium uppercase tracking-[0.16em] text-charcoal cursor-pointer"
              >
                <span>Care &amp; Storage</span>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 transition-transform',
                    openAccordion === 'care' && 'rotate-180',
                  )}
                  aria-hidden="true"
                />
              </button>
              {openAccordion === 'care' ? (
                <p className="pb-5 text-xs leading-relaxed text-umber">
                  {product.careInstructions ||
                    'Fabric-specific care guidance will be supplied by the client with each genuine SKU.'}
                </p>
              ) : null}
            </div>

            <div>
              <button
                type="button"
                aria-expanded={openAccordion === 'delivery'}
                onClick={() => setOpenAccordion('delivery')}
                className="flex min-h-[52px] w-full items-center justify-between text-left text-xs font-medium uppercase tracking-[0.16em] text-charcoal cursor-pointer"
              >
                <span>Physical Store Viewing</span>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 transition-transform',
                    openAccordion === 'delivery' && 'rotate-180',
                  )}
                  aria-hidden="true"
                />
              </button>
              {openAccordion === 'delivery' ? (
                <div className="space-y-2 pb-5 text-xs leading-relaxed text-umber">
                  <p>
                    Store address, opening hours, and appointment telephone details remain
                    configurable placeholders awaiting client confirmation.
                  </p>
                  <Link
                    href="/visit-store"
                    className="inline-flex min-h-[36px] items-center border-b border-burgundy/50 font-medium uppercase tracking-[0.14em] text-burgundy hover:border-burgundy"
                  >
                    Visit Store Information
                  </Link>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Mobile Purchase Bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-border-warm bg-ivory/98 px-4 py-3 shadow-[0_-4px_16px_rgba(25,23,22,0.08)] lg:hidden">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-charcoal">
            {selectedVariant?.colorName ?? product.name}
          </p>
          {selectedVariant ? (
            <PriceDisplay pricePaise={selectedVariant.pricePaise} size="sm" />
          ) : null}
        </div>
        <Button
          variant="primary"
          size="md"
          disabled={isOutOfStock}
          onClick={handleAddToCart}
          className="shrink-0"
        >
          {isOutOfStock ? 'Out of Stock' : 'Add to Bag'}
        </Button>
      </div>
    </div>
  );
}
