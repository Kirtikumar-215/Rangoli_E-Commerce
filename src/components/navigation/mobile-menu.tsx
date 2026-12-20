'use client';

import * as React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { Heart, Search, ShoppingBag, User, X } from 'lucide-react';
import { PRIMARY_NAV_ITEMS } from '@/constants/navigation';
import { FEATURED_CATEGORIES } from '@/constants/preview-catalog';
import { IconButton } from '@/components/ui/icon-button';

export interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  wishlistCount: number;
  bagCount: number;
  onOpenSearch?: () => void;
  onOpenCart?: () => void;
}

export function MobileMenu({
  open,
  onClose,
  wishlistCount,
  bagCount,
  onOpenSearch,
  onOpenCart,
}: MobileMenuProps) {
  React.useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          data-slot="mobile-menu"
          className="fixed inset-0 z-50 lg:hidden"
        >
          <motion.button
            type="button"
            aria-label="Close navigation menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-burgundy-deep/60"
          />

          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex h-full w-full max-w-sm flex-col bg-ivory text-charcoal shadow-2xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-border-warm px-5">
              <span className="font-serif text-xl tracking-[0.22em] text-burgundy">
                RANGOLI
              </span>
              <IconButton label="Close menu" onClick={onClose}>
                <X className="h-5 w-5" aria-hidden="true" />
              </IconButton>
            </div>

            <nav aria-label="Mobile primary" className="flex-1 overflow-y-auto px-5 py-6">
              <ul className="space-y-1">
                {PRIMARY_NAV_ITEMS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onClose}
                      className="flex min-h-[48px] items-center justify-between border-b border-border-subtle font-serif text-xl text-charcoal transition-colors hover:text-burgundy"
                    >
                      <span>{item.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="mt-8">
                <p className="mb-3 text-[0.68rem] font-medium uppercase tracking-[0.2em] text-gold-ink">
                  Categories
                </p>
                <ul className="grid grid-cols-1 gap-2">
                  {FEATURED_CATEGORIES.map((cat) => (
                    <li key={cat.id}>
                      <Link
                        href={cat.href}
                        onClick={onClose}
                        className="flex min-h-[44px] items-center text-sm text-umber transition-colors hover:text-burgundy"
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </nav>

            <div className="grid grid-cols-4 border-t border-border-warm bg-beige/50">
              {onOpenSearch ? (
                <button
                  type="button"
                  onClick={onOpenSearch}
                  className="flex min-h-[56px] flex-col items-center justify-center gap-1 text-[0.65rem] uppercase tracking-[0.08em] text-charcoal hover:text-burgundy cursor-pointer"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  <span>Search</span>
                </button>
              ) : (
                <Link
                  href="/shop"
                  onClick={onClose}
                  className="flex min-h-[56px] flex-col items-center justify-center gap-1 text-[0.65rem] uppercase tracking-[0.08em] text-charcoal hover:text-burgundy"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  <span>Search</span>
                </Link>
              )}
              <Link
                href="/account"
                onClick={onClose}
                className="flex min-h-[56px] flex-col items-center justify-center gap-1 text-[0.65rem] uppercase tracking-[0.08em] text-charcoal hover:text-burgundy"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                <span>Account</span>
              </Link>
              <Link
                href="/wishlist"
                onClick={onClose}
                className="flex min-h-[56px] flex-col items-center justify-center gap-1 text-[0.65rem] uppercase tracking-[0.08em] text-charcoal hover:text-burgundy"
              >
                <Heart className="h-4 w-4" aria-hidden="true" />
                <span>Saved ({wishlistCount})</span>
              </Link>
              {onOpenCart ? (
                <button
                  type="button"
                  onClick={onOpenCart}
                  className="flex min-h-[56px] flex-col items-center justify-center gap-1 text-[0.65rem] uppercase tracking-[0.08em] text-charcoal hover:text-burgundy cursor-pointer"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  <span>Bag ({bagCount})</span>
                </button>
              ) : (
                <Link
                  href="/cart"
                  onClick={onClose}
                  className="flex min-h-[56px] flex-col items-center justify-center gap-1 text-[0.65rem] uppercase tracking-[0.08em] text-charcoal hover:text-burgundy"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  <span>Bag ({bagCount})</span>
                </Link>
              )}
            </div>
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
