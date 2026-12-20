'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import type { DataSourceMode, StorefrontProduct } from '@/types/catalog';
import { useUiPreviewStore } from '@/lib/store';
import { getMaxPurchasableQuantity } from '@/lib/commerce/cart-math';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { PriceDisplay } from '@/components/ui/price-display';
import { cn } from '@/lib/utils';

export interface WishlistClientProps {
  products: StorefrontProduct[];
  source: DataSourceMode;
}

export function WishlistClient({ products, source }: WishlistClientProps) {
  const wishlistIds = useUiPreviewStore((s) => s.wishlistIds);
  const toggleWishlist = useUiPreviewStore((s) => s.toggleWishlist);
  const addCartItem = useUiPreviewStore((s) => s.addCartItem);
  const setCartDrawerOpen = useUiPreviewStore((s) => s.setCartDrawerOpen);

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  if (savedProducts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-5 border border-border-warm bg-white px-6 py-20 text-center">
        <Heart className="h-12 w-12 text-border-warm" aria-hidden="true" />
        <div className="space-y-2">
          <h2 className="font-serif text-3xl text-charcoal">No saved sarees yet</h2>
          <p className="max-w-md text-sm leading-relaxed text-umber">
            Tap the heart icon on any saree card or product page to save pieces for
            later comparison.
          </p>
        </div>
        <Link href="/shop" className={cn(buttonVariants({ variant: 'primary', size: 'lg' }))}>
          Explore Catalogue
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {source === 'preview' ? (
        <div className="border border-gold/50 bg-gold/10 px-4 py-3 text-xs text-charcoal">
          <strong className="font-medium text-burgundy">Guest Wishlist Preview:</strong>{' '}
          Saved IDs persist in your browser and merge automatically into Supabase once
          cloud authentication is connected.
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {savedProducts.map((product) => {
          const primaryVariant =
            product.variants.find((v) => v.availability !== 'out_of_stock') ??
            product.variants[0];
          const primaryImg =
            product.images.find((i) => i.isPrimary) ?? product.images[0];
          const maxQty = primaryVariant
            ? getMaxPurchasableQuantity(primaryVariant)
            : 0;
          const isOos = !primaryVariant || maxQty === 0;
          const hasMultipleVariants = product.variants.length > 1;

          const handleMoveToCart = () => {
            if (!primaryVariant || isOos) return;
            addCartItem(
              {
                productId: product.id,
                productSlug: product.slug,
                variantId: primaryVariant.id,
                quantity: 1,
              },
              maxQty,
            );
            setCartDrawerOpen(true);
          };

          return (
            <article
              key={product.id}
              className="flex flex-col gap-3 border border-border-subtle bg-white p-3"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-beige">
                <Link href={`/product/${product.slug}`} className="block h-full w-full">
                  <Image
                    src={primaryImg?.url ?? '/images/products/sample-01-burgundy.jpg'}
                    alt={primaryImg?.alt ?? product.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover"
                  />
                </Link>
                <div className="pointer-events-none absolute left-2 top-2 flex flex-wrap gap-1">
                  {isOos ? <Badge variant="neutral">Sold Out</Badge> : null}
                  {primaryVariant?.isUniquePiece && !isOos ? (
                    <Badge variant="burgundy">1-of-1</Badge>
                  ) : null}
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${product.name} from wishlist`}
                  onClick={() => toggleWishlist(product.id)}
                  className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center bg-ivory/90 text-charcoal hover:bg-white hover:text-burgundy cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-1 flex-col gap-1.5 px-1">
                <p className="text-[0.65rem] uppercase tracking-[0.14em] text-umber">
                  {product.categoryName}
                </p>
                <Link
                  href={`/product/${product.slug}`}
                  className="font-serif text-lg leading-snug text-charcoal hover:text-burgundy"
                >
                  {product.name}
                </Link>
                {primaryVariant ? (
                  <PriceDisplay
                    pricePaise={primaryVariant.pricePaise}
                    mrpPaise={
                      primaryVariant.mrpPaise > primaryVariant.pricePaise
                        ? primaryVariant.mrpPaise
                        : undefined
                    }
                    size="sm"
                  />
                ) : null}
              </div>

              <div className="pt-1">
                {isOos ? (
                  <Button variant="outline" size="sm" fullWidth disabled>
                    Out of Stock
                  </Button>
                ) : hasMultipleVariants ? (
                  <Link
                    href={`/product/${product.slug}`}
                    className={cn(
                      buttonVariants({ variant: 'outline', size: 'sm', fullWidth: true }),
                    )}
                  >
                    Select Variant
                  </Link>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    fullWidth
                    onClick={handleMoveToCart}
                  >
                    <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Move to Bag</span>
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
