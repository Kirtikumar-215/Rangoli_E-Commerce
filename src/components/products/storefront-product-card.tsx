'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Box, Heart, Sparkles } from 'lucide-react';
import type { StorefrontProduct } from '@/types/catalog';
import { useUiPreviewStore } from '@/lib/store';
import { Badge } from '@/components/ui/badge';
import { PriceDisplay } from '@/components/ui/price-display';
import { cn } from '@/lib/utils';

export interface StorefrontProductCardProps {
  product: StorefrontProduct;
  className?: string;
}

export function StorefrontProductCard({
  product,
  className,
}: StorefrontProductCardProps) {
  const wishlistIds = useUiPreviewStore((s) => s.wishlistIds);
  const toggleWishlist = useUiPreviewStore((s) => s.toggleWishlist);
  const addCartItem = useUiPreviewStore((s) => s.addCartItem);
  const setCartDrawerOpen = useUiPreviewStore((s) => s.setCartDrawerOpen);

  const primaryVariant = product.variants[0];
  const primaryImg =
    product.images.find((i) => i.isPrimary) ?? product.images[0];
  const secondaryImg = product.images.find((i) => !i.isPrimary);

  const isSaved = wishlistIds.includes(product.id);
  const isSoldOut =
    product.variants.length === 0 ||
    product.variants.every((v) => v.availability === 'out_of_stock');
  const hasUnique = product.variants.some((v) => v.isUniquePiece);

  const handleQuickAdd = () => {
    if (!primaryVariant || primaryVariant.availability === 'out_of_stock') return;
    addCartItem(
      {
        productId: product.id,
        productSlug: product.slug,
        variantId: primaryVariant.id,
        quantity: 1,
      },
      primaryVariant.maxOrderQuantity,
    );
    setCartDrawerOpen(true);
  };

  return (
    <article
      data-slot="storefront-product-card"
      className={cn('group flex h-full flex-col gap-3', className)}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden border border-border-subtle bg-beige">
        <Link
          href={`/product/${product.slug}`}
          className="block h-full w-full"
          aria-label={`View ${product.name}`}
        >
          {primaryImg ? (
            <Image
              src={primaryImg.url}
              alt={primaryImg.alt}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className={cn(
                'object-cover transition-all duration-700 ease-[var(--ease-silk)] group-hover:scale-[1.03]',
                isSoldOut && 'opacity-75 grayscale-[20%]',
                secondaryImg && 'group-hover:opacity-0',
              )}
            />
          ) : null}
          {secondaryImg ? (
            <Image
              src={secondaryImg.url}
              alt={secondaryImg.alt}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover opacity-0 transition-opacity duration-700 ease-[var(--ease-silk)] group-hover:opacity-100"
            />
          ) : null}
        </Link>

        {/* Status Badges */}
        <div className="pointer-events-none absolute left-2.5 right-14 top-2.5 flex flex-wrap gap-1.5">
          {isSoldOut ? (
            <Badge variant="burgundy">Sold Out</Badge>
          ) : hasUnique ? (
            <Badge variant="burgundy">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              1-of-1
            </Badge>
          ) : null}
          {product.has3D ? (
            <Badge variant="gold">
              <Box className="h-3 w-3" aria-hidden="true" />
              3D
            </Badge>
          ) : null}
          {product.isSamplePreview ? <Badge variant="neutral">Sample</Badge> : null}
        </div>

        {/* Wishlist Toggle */}
        <button
          type="button"
          aria-label={
            isSaved
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          aria-pressed={isSaved}
          onClick={() => toggleWishlist(product.id)}
          className="absolute right-2 top-2 inline-flex h-10 w-10 items-center justify-center bg-ivory/90 text-charcoal transition-colors hover:bg-white hover:text-burgundy cursor-pointer"
        >
          <Heart
            className={cn('h-4 w-4', isSaved && 'fill-burgundy text-burgundy')}
            aria-hidden="true"
          />
        </button>

        {/* Action Strip */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full border-t border-border-warm bg-ivory/95 transition-transform duration-300 ease-[var(--ease-silk)] group-hover:translate-y-0 group-focus-within:translate-y-0">
          {isSoldOut ? (
            <Link
              href={`/product/${product.slug}`}
              className="flex min-h-[44px] w-full items-center justify-center text-[0.68rem] font-medium uppercase tracking-[0.14em] text-umber hover:bg-beige"
            >
              Sold Out · View Details
            </Link>
          ) : product.variants.length > 1 ? (
            <Link
              href={`/product/${product.slug}`}
              className="flex min-h-[44px] w-full items-center justify-center text-[0.68rem] font-medium uppercase tracking-[0.14em] text-burgundy hover:bg-beige"
            >
              Select Variant ({product.variants.length})
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleQuickAdd}
              className="flex min-h-[44px] w-full items-center justify-center text-[0.68rem] font-medium uppercase tracking-[0.14em] text-burgundy hover:bg-beige cursor-pointer"
            >
              Add to Bag
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5">
        <p className="text-[0.68rem] uppercase tracking-[0.14em] text-umber">
          {product.categoryName} &middot; {product.fabric}
        </p>
        <Link
          href={`/product/${product.slug}`}
          className="font-serif text-[1.06rem] leading-snug text-charcoal transition-colors hover:text-burgundy"
        >
          {product.name}
        </Link>
        {product.variants.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {product.variants.slice(0, 4).map((v) => (
              <span
                key={v.id}
                title={v.colorName}
                aria-label={v.colorName}
                className="h-3 w-3 border border-charcoal/25"
                style={{ backgroundColor: v.colorHex }}
              />
            ))}
            <span className="text-xs text-umber">{primaryVariant?.colorName}</span>
          </div>
        ) : null}
        {primaryVariant ? (
          <PriceDisplay
            pricePaise={primaryVariant.pricePaise}
            mrpPaise={
              primaryVariant.mrpPaise > primaryVariant.pricePaise
                ? primaryVariant.mrpPaise
                : undefined
            }
            size="sm"
            className="mt-auto pt-1"
          />
        ) : null}
      </div>
    </article>
  );
}
