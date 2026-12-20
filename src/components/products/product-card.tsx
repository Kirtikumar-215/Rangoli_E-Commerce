'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Box, Eye, Heart } from 'lucide-react';
import type { SampleProduct } from '@/types/catalog';
import { useUiPreviewStore } from '@/lib/store';
import { Badge } from '@/components/ui/badge';
import { PriceDisplay } from '@/components/ui/price-display';
import { cn } from '@/lib/utils';

export interface ProductCardProps {
  product: SampleProduct;
  className?: string;
}

export function ProductCard({ product, className }: ProductCardProps) {
  const wishlistIds = useUiPreviewStore((s) => s.wishlistIds);
  const toggleWishlist = useUiPreviewStore((s) => s.toggleWishlist);
  const setQuickViewProductId = useUiPreviewStore((s) => s.setQuickViewProductId);
  const isSaved = wishlistIds.includes(product.id);

  return (
    <article
      data-slot="product-card"
      className={cn('group flex flex-col gap-3', className)}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden border border-border-subtle bg-beige">
        <Link
          href={`/product/${product.slug}`}
          className="block h-full w-full"
          aria-label={`View ${product.name}`}
        >
          <Image
            src={product.image}
            alt={product.alt}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-700 ease-[var(--ease-silk)] group-hover:scale-[1.03]"
          />
        </Link>

        {/* Subtle Top Badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.has3DTeaser ? (
            <Badge variant="gold">
              <Box className="h-3 w-3" aria-hidden="true" />
              3D Ready
            </Badge>
          ) : null}
          {product.isSamplePreview ? (
            <Badge variant="neutral">Sample</Badge>
          ) : null}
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

        {/* Subtle Quick View Bar */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full border-t border-border-warm bg-ivory/95 transition-transform duration-300 ease-[var(--ease-silk)] group-hover:translate-y-0 group-focus-within:translate-y-0">
          <button
            type="button"
            onClick={() => setQuickViewProductId(product.id)}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.14em] text-burgundy hover:bg-beige cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Quick View</span>
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5">
        <p className="text-[0.68rem] uppercase tracking-[0.14em] text-umber">
          {product.categoryLabel}
        </p>
        <Link
          href={`/product/${product.slug}`}
          className="font-serif text-[1.08rem] leading-snug text-charcoal transition-colors hover:text-burgundy"
        >
          {product.name}
        </Link>
        <div className="flex items-center gap-2 pt-0.5">
          <span
            aria-hidden="true"
            className="h-3 w-3 border border-charcoal/25"
            style={{ backgroundColor: product.colorHex }}
          />
          <span className="text-xs text-umber">{product.colorName}</span>
        </div>
        <PriceDisplay
          pricePaise={product.pricePaise}
          mrpPaise={product.mrpPaise}
          size="sm"
          className="pt-0.5"
        />
      </div>
    </article>
  );
}
