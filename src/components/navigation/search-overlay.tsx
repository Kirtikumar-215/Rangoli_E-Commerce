'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Search, X } from 'lucide-react';
import { useUiPreviewStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';

const QUICK_SEARCH_TERMS = ['Silk', 'Bridal', 'Cotton', 'Tissue', 'Burgundy', 'Organza'];

export function SearchOverlay() {
  const router = useRouter();
  const open = useUiPreviewStore((s) => s.searchOpen);
  const setOpen = useUiPreviewStore((s) => s.setSearchOpen);
  const [term, setTerm] = React.useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = term.trim();
    setOpen(false);
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <AnimatePresence>
      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search RANGOLI catalogue"
          className="fixed inset-0 z-50"
        >
          <motion.button
            type="button"
            aria-label="Close search"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-burgundy-deep/55"
          />
          <motion.div
            initial={{ y: -24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -16, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="relative border-b border-border-warm bg-ivory px-5 py-8 shadow-xl sm:px-8"
          >
            <div className="mx-auto max-w-3xl space-y-5">
              <div className="flex items-center justify-between">
                <p className="text-[0.68rem] font-medium uppercase tracking-[0.22em] text-gold-ink">
                  Search Catalogue
                </p>
                <IconButton label="Close search" onClick={() => setOpen(false)}>
                  <X className="h-5 w-5" aria-hidden="true" />
                </IconButton>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-umber"
                    aria-hidden="true"
                  />
                  <label htmlFor="header-search-input" className="sr-only">
                    Search sarees by name, SKU, fabric, or occasion
                  </label>
                  <input
                    ref={inputRef}
                    id="header-search-input"
                    type="search"
                    value={term}
                    onChange={(e) => setTerm(e.target.value)}
                    placeholder="Search sarees by name, SKU, fabric, colour, or occasion..."
                    className="min-h-[48px] w-full border border-border-warm bg-white pl-10 pr-4 text-sm text-charcoal focus:border-burgundy focus:outline-none"
                  />
                </div>
                <Button type="submit" size="md" className="min-h-[48px]">
                  Search
                </Button>
              </form>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-umber">Quick suggestions:</span>
                {QUICK_SEARCH_TERMS.map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      router.push(`/shop?q=${encodeURIComponent(sug)}`);
                    }}
                    className="min-h-[34px] border border-border-warm bg-white px-3 text-charcoal transition-colors hover:border-burgundy hover:text-burgundy cursor-pointer"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
