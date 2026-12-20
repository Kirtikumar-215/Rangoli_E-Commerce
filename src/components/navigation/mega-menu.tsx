'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { FEATURED_CATEGORIES, FEATURED_COLLECTIONS } from '@/constants/preview-catalog';

export interface MegaMenuProps {
  open: boolean;
  onClose: () => void;
}

export function MegaMenu({ open, onClose }: MegaMenuProps) {
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          role="region"
          aria-label="Shop sarees menu"
          data-slot="mega-menu"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          onMouseLeave={onClose}
          className="absolute inset-x-0 top-full z-40 border-b border-border-warm bg-ivory shadow-[0_18px_40px_rgba(25,23,22,0.08)]"
        >
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-8 py-10 lg:grid-cols-12 lg:px-12">
            <div className="lg:col-span-4">
              <p className="mb-4 text-[0.68rem] font-medium uppercase tracking-[0.2em] text-gold-ink">
                Shop by Category
              </p>
              <ul className="space-y-2.5">
                {FEATURED_CATEGORIES.map((category) => (
                  <li key={category.id}>
                    <Link
                      href={category.href}
                      onClick={onClose}
                      className="group flex items-baseline justify-between border-b border-border-subtle pb-2 text-sm text-charcoal transition-colors hover:border-burgundy hover:text-burgundy"
                    >
                      <span>{category.name}</span>
                      <span className="text-[0.65rem] uppercase tracking-[0.12em] text-umber group-hover:text-burgundy">
                        Explore
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-4">
              <p className="mb-4 text-[0.68rem] font-medium uppercase tracking-[0.2em] text-gold-ink">
                Curated Edits
              </p>
              <ul className="space-y-3">
                {FEATURED_COLLECTIONS.map((col) => (
                  <li key={col.id}>
                    <Link
                      href={col.href}
                      onClick={onClose}
                      className="block border border-border-subtle bg-white p-4 transition-colors hover:border-burgundy"
                    >
                      <p className="text-[0.65rem] uppercase tracking-[0.16em] text-gold-ink">
                        {col.eyebrow}
                      </p>
                      <p className="mt-1 font-serif text-lg text-charcoal">{col.title}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col justify-between border border-border-warm bg-burgundy-deep p-6 text-ivory lg:col-span-4 on-dark">
              <div className="space-y-2">
                <p className="text-[0.65rem] uppercase tracking-[0.2em] text-gold">
                  Atelier Note
                </p>
                <p className="font-serif text-2xl leading-snug">
                  Crafted for enduring heritage & modern drape.
                </p>
                <p className="text-xs leading-relaxed text-ivory/80">
                  Phase 2 preview menu. Live inventory, filters, and genuine client SKU
                  collections connect in Phases 3–4.
                </p>
              </div>
              <Link
                href="/shop"
                onClick={onClose}
                className="mt-6 inline-flex w-fit items-center border-b border-gold pb-1 text-xs uppercase tracking-[0.16em] text-gold transition-colors hover:border-ivory hover:text-ivory"
              >
                View All Sarees
              </Link>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
