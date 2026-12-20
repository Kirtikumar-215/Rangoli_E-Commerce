'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useUiPreviewStore } from '@/lib/store';
import { formatINR } from '@/lib/money';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function CartPageClient() {
  const cartItems = useUiPreviewStore((s) => s.cartItems);
  const summary = useUiPreviewStore((s) => s.cartSummary);
  const revalidating = useUiPreviewStore((s) => s.cartRevalidating);
  const updateCartQuantity = useUiPreviewStore((s) => s.updateCartQuantity);
  const removeCartItem = useUiPreviewStore((s) => s.removeCartItem);
  const clearCart = useUiPreviewStore((s) => s.clearCart);

  if (cartItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-5 border border-border-warm bg-white px-6 py-20 text-center">
        <ShoppingBag className="h-12 w-12 text-border-warm" aria-hidden="true" />
        <div className="space-y-2">
          <h2 className="font-serif text-3xl text-charcoal">Your shopping bag is empty</h2>
          <p className="max-w-md text-sm leading-relaxed text-umber">
            Browse our saree catalogue, inspect weaves and variants, and add pieces to
            your bag. Guest bag items persist safely in your browser.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/shop" className={cn(buttonVariants({ variant: 'primary', size: 'lg' }))}>
            Explore Catalogue
          </Link>
          <Link
            href="/wishlist"
            className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
          >
            View Wishlist
          </Link>
        </div>
      </div>
    );
  }

  const lines = summary?.lines ?? [];

  return (
    <div className="space-y-6">
      {summary?.source === 'preview' ? (
        <div className="border border-gold/50 bg-gold/10 px-4 py-3 text-xs text-charcoal">
          <strong className="font-medium text-burgundy">Preview Mode Active:</strong>{' '}
          Cart IDs are stored in your browser, and every price, discount, stock status,
          and one-of-one cap below is recomputed server-side from{' '}
          <code className="text-burgundy">/api/cart/revalidate</code>.
        </div>
      ) : null}

      {summary?.hasAdjustments || summary?.hasBlockedItems ? (
        <div className="flex items-start gap-3 border border-burgundy/30 bg-burgundy/5 px-4 py-3 text-xs text-burgundy">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            One or more items were adjusted to match server-side availability or
            one-of-one purchase limits. Remove unavailable pieces before checkout.
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Line Items */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between border-b border-border-warm pb-3">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-charcoal">
              {revalidating ? (
                <span className="inline-flex items-center gap-2 text-umber">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Validating bag...
                </span>
              ) : (
                `${summary?.itemCount ?? cartItems.length} Item(s)`
              )}
            </p>
            <Button variant="ghost" size="sm" onClick={clearCart}>
              Clear Bag
            </Button>
          </div>

          {lines.length === 0 && revalidating ? (
            <div className="flex h-48 items-center justify-center border border-border-subtle bg-white text-sm text-umber">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-burgundy" aria-hidden="true" />
              Revalidating items against server catalogue...
            </div>
          ) : (
            <ul className="divide-y divide-border-subtle border border-border-warm bg-white">
              {lines.map((line) => {
                const oos = line.availability === 'out_of_stock';
                const cap = line.isUniquePiece ? 1 : 20;
                const displayQty = oos ? 0 : line.allowedQuantity;

                return (
                  <li
                    key={line.variantId}
                    className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start"
                  >
                    <Link
                      href={`/product/${line.productSlug}`}
                      className="relative aspect-[3/4] w-24 shrink-0 overflow-hidden border border-border-subtle bg-beige"
                    >
                      <Image
                        src={line.imageUrl}
                        alt={line.imageAlt}
                        fill
                        sizes="96px"
                        className="object-cover"
                      />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col gap-3">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1">
                          <div className="flex flex-wrap gap-1.5">
                            {line.isSamplePreview ? (
                              <Badge variant="neutral">Sample</Badge>
                            ) : null}
                            {line.isUniquePiece ? (
                              <Badge variant="burgundy">One-of-a-Kind · Max 1</Badge>
                            ) : null}
                            {oos ? <Badge variant="neutral">Out of Stock</Badge> : null}
                          </div>
                          <Link
                            href={`/product/${line.productSlug}`}
                            className="block font-serif text-xl leading-snug text-charcoal hover:text-burgundy"
                          >
                            {line.productName}
                          </Link>
                          <p className="text-xs text-umber">
                            {line.colorName} · SKU:{' '}
                            <span className="font-mono text-charcoal">{line.sku}</span>
                          </p>
                          <p className="tabular-price text-xs text-umber">
                            Unit price: {formatINR(line.unitPricePaise)}
                            {line.mrpPaise > line.unitPricePaise ? (
                              <span className="ml-2 line-through">
                                {formatINR(line.mrpPaise)}
                              </span>
                            ) : null}
                          </p>
                        </div>

                        <p className="tabular-price font-serif text-xl text-charcoal sm:text-right">
                          {formatINR(line.lineSubtotalPaise)}
                        </p>
                      </div>

                      {line.adjustmentReason ? (
                        <p className="flex items-center gap-1.5 text-xs text-burgundy">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{line.adjustmentReason}</span>
                        </p>
                      ) : null}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        {!oos ? (
                          <div className="flex items-center gap-3">
                            <div className="inline-flex items-center border border-border-warm bg-ivory">
                              <button
                                type="button"
                                aria-label={`Decrease quantity of ${line.productName}`}
                                onClick={() =>
                                  updateCartQuantity(line.variantId, displayQty - 1, cap)
                                }
                                className="flex h-10 w-10 items-center justify-center text-charcoal hover:bg-beige cursor-pointer"
                              >
                                <Minus className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <span
                                data-testid={`cart-qty-${line.variantId}`}
                                className="tabular-price flex w-10 items-center justify-center text-sm font-medium"
                              >
                                {displayQty}
                              </span>
                              <button
                                type="button"
                                aria-label={`Increase quantity of ${line.productName}`}
                                disabled={displayQty >= cap}
                                onClick={() =>
                                  updateCartQuantity(line.variantId, displayQty + 1, cap)
                                }
                                className="flex h-10 w-10 items-center justify-center text-charcoal hover:bg-beige disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <Plus className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                            {line.isUniquePiece ? (
                              <span className="text-[0.7rem] text-umber">
                                Unique piece capped at 1
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-xs text-burgundy">
                            Remove to proceed when checkout launches.
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => removeCartItem(line.variantId)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-umber transition-colors hover:text-burgundy cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Summary Card */}
        <aside className="lg:col-span-4">
          <div className="sticky top-[calc(var(--header-height)+1.5rem)] space-y-5 border border-border-warm bg-white p-6">
            <h2 className="font-serif text-2xl text-charcoal">Order Summary</h2>

            <dl className="space-y-3 border-y border-border-subtle py-4 text-sm">
              <div className="flex justify-between text-umber">
                <dt>MRP Total</dt>
                <dd className="tabular-price">
                  {summary ? formatINR(summary.mrpTotalPaise) : '—'}
                </dd>
              </div>
              {summary && summary.savingsPaise > 0 ? (
                <div className="flex justify-between text-gold-ink">
                  <dt>Savings</dt>
                  <dd className="tabular-price">-{formatINR(summary.savingsPaise)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between text-umber">
                <dt>Shipping &amp; GST</dt>
                <dd className="text-xs">Calculated in Phase 5</dd>
              </div>
              <div className="flex items-center justify-between border-t border-border-subtle pt-3 font-medium text-charcoal">
                <dt>Estimated Subtotal</dt>
                <dd
                  data-testid="cart-subtotal"
                  className="tabular-price font-serif text-2xl"
                >
                  {summary ? formatINR(summary.subtotalPaise) : '—'}
                </dd>
              </div>
            </dl>

            <div className="space-y-2.5">
              <Link
                href="/checkout"
                className={cn(
                  buttonVariants({ variant: 'primary', size: 'lg', fullWidth: true }),
                )}
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/shop"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'md', fullWidth: true }),
                )}
              >
                Continue Shopping
              </Link>
            </div>

            <p className="text-[0.7rem] leading-relaxed text-umber">
              Online payments (Razorpay), stock reservations, and GST invoicing are
              scheduled for Phase 5. Signing in merges your guest bag without duplicates
              once Supabase credentials are connected.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
