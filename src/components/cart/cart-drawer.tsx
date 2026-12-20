'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useUiPreviewStore } from '@/lib/store';
import { formatINR } from '@/lib/money';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { cn } from '@/lib/utils';

export function CartDrawer() {
  const open = useUiPreviewStore((s) => s.cartDrawerOpen);
  const setOpen = useUiPreviewStore((s) => s.setCartDrawerOpen);
  const cartItems = useUiPreviewStore((s) => s.cartItems);
  const summary = useUiPreviewStore((s) => s.cartSummary);
  const revalidating = useUiPreviewStore((s) => s.cartRevalidating);
  const updateCartQuantity = useUiPreviewStore((s) => s.updateCartQuantity);
  const removeCartItem = useUiPreviewStore((s) => s.removeCartItem);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen]);

  const lines = summary?.lines ?? [];
  const totalCount =
    summary?.itemCount ?? cartItems.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <AnimatePresence>
      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Shopping bag"
          data-slot="cart-drawer"
          className="fixed inset-0 z-50 flex justify-end"
        >
          <motion.button
            type="button"
            aria-label="Close shopping bag"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-burgundy-deep/60"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex h-full w-full max-w-md flex-col border-l border-border-warm bg-ivory text-charcoal shadow-2xl"
          >
            {/* Header */}
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-border-warm px-5">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-4 w-4 text-burgundy" aria-hidden="true" />
                <h2 className="font-serif text-xl text-charcoal">
                  Shopping Bag{' '}
                  <span className="tabular-price text-sm text-umber">
                    ({totalCount})
                  </span>
                </h2>
              </div>
              <IconButton label="Close shopping bag" onClick={() => setOpen(false)}>
                <X className="h-5 w-5" aria-hidden="true" />
              </IconButton>
            </div>

            {summary?.source === 'preview' ? (
              <div className="border-b border-gold/40 bg-gold/10 px-5 py-2 text-[0.7rem] text-charcoal">
                <strong className="font-medium text-burgundy">Preview Mode:</strong>{' '}
                Prices &amp; availability verified server-side from sample data.
              </div>
            ) : null}

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {cartItems.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
                  <ShoppingBag className="h-10 w-10 text-border-warm" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="font-serif text-2xl text-charcoal">Your bag is empty</p>
                    <p className="max-w-xs text-xs leading-relaxed text-umber">
                      Explore curated sarees, compare weaves, and save favourites to your
                      bag.
                    </p>
                  </div>
                  <Link
                    href="/shop"
                    onClick={() => setOpen(false)}
                    className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}
                  >
                    Explore Sarees
                  </Link>
                </div>
              ) : revalidating && lines.length === 0 ? (
                <div
                  role="status"
                  className="flex h-40 items-center justify-center gap-2 text-xs text-umber"
                >
                  <Loader2 className="h-4 w-4 animate-spin text-burgundy" aria-hidden="true" />
                  <span>Validating prices &amp; stock...</span>
                </div>
              ) : (
                <ul className="divide-y divide-border-subtle">
                  {lines.map((line) => {
                    const oos = line.availability === 'out_of_stock';
                    const cap = line.isUniquePiece ? 1 : 20;
                    const displayQty = oos ? 0 : line.allowedQuantity;

                    return (
                      <li key={line.variantId} className="flex gap-4 py-4 first:pt-0">
                        <Link
                          href={`/product/${line.productSlug}`}
                          onClick={() => setOpen(false)}
                          className="relative aspect-[3/4] w-20 shrink-0 overflow-hidden border border-border-subtle bg-beige"
                        >
                          <Image
                            src={line.imageUrl}
                            alt={line.imageAlt}
                            fill
                            sizes="80px"
                            className="object-cover"
                          />
                        </Link>

                        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                href={`/product/${line.productSlug}`}
                                onClick={() => setOpen(false)}
                                className="line-clamp-2 font-serif text-base leading-snug text-charcoal hover:text-burgundy"
                              >
                                {line.productName}
                              </Link>
                              <button
                                type="button"
                                aria-label={`Remove ${line.productName} from bag`}
                                onClick={() => removeCartItem(line.variantId)}
                                className="shrink-0 p-1 text-umber transition-colors hover:text-burgundy cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                            <p className="mt-0.5 text-[0.7rem] text-umber">
                              {line.colorName} · <span className="font-mono">{line.sku}</span>
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {line.isUniquePiece ? (
                                <Badge variant="burgundy">1-of-1</Badge>
                              ) : null}
                              {oos ? <Badge variant="neutral">Sold Out</Badge> : null}
                            </div>
                            {line.adjustmentReason ? (
                              <p className="mt-1.5 flex items-center gap-1 text-[0.68rem] text-burgundy">
                                <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                                <span>{line.adjustmentReason}</span>
                              </p>
                            ) : null}
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            {!oos ? (
                              <div className="inline-flex items-center border border-border-warm bg-white">
                                <button
                                  type="button"
                                  aria-label={`Decrease quantity of ${line.productName}`}
                                  onClick={() =>
                                    updateCartQuantity(line.variantId, displayQty - 1, cap)
                                  }
                                  className="flex h-8 w-8 items-center justify-center text-charcoal hover:bg-beige cursor-pointer"
                                >
                                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <span className="tabular-price flex w-8 items-center justify-center text-xs font-medium">
                                  {displayQty}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Increase quantity of ${line.productName}`}
                                  disabled={displayQty >= cap}
                                  onClick={() =>
                                    updateCartQuantity(line.variantId, displayQty + 1, cap)
                                  }
                                  className="flex h-8 w-8 items-center justify-center text-charcoal hover:bg-beige disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-[0.7rem] text-burgundy">
                                Unavailable
                              </span>
                            )}
                            <span className="tabular-price text-sm font-medium text-charcoal">
                              {formatINR(line.lineSubtotalPaise)}
                            </span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer */}
            {cartItems.length > 0 ? (
              <div className="shrink-0 space-y-3 border-t border-border-warm bg-white px-5 py-5">
                {summary ? (
                  <div className="space-y-1.5 text-sm">
                    {summary.savingsPaise > 0 ? (
                      <div className="flex justify-between text-xs text-umber">
                        <span>Savings off MRP</span>
                        <span className="tabular-price text-gold-ink">
                          -{formatINR(summary.savingsPaise)}
                        </span>
                      </div>
                    ) : null}
                    <div className="flex items-center justify-between font-medium text-charcoal">
                      <span>Estimated Subtotal</span>
                      <span className="tabular-price font-serif text-xl">
                        {formatINR(summary.subtotalPaise)}
                      </span>
                    </div>
                  </div>
                ) : null}

                {revalidating ? (
                  <p className="text-[0.68rem] text-umber">
                    Refreshing server-side prices...
                  </p>
                ) : null}

                <p className="text-[0.68rem] leading-relaxed text-umber">
                  Taxes, shipping, and coupon validation calculate at checkout (Phase 5).
                  No payment is processed in Phase 4.
                </p>

                <div className="flex flex-col gap-2">
                  <Link
                    href="/cart"
                    onClick={() => setOpen(false)}
                    className={cn(
                      buttonVariants({ variant: 'primary', size: 'md', fullWidth: true }),
                    )}
                  >
                    View Full Shopping Bag
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setOpen(false)}
                    className={cn(
                      buttonVariants({ variant: 'secondary', size: 'sm', fullWidth: true }),
                    )}
                  >
                    Proceed to Checkout
                  </Link>
                </div>
              </div>
            ) : null}
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
