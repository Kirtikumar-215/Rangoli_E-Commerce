'use client';

import * as React from 'react';
import Link from 'next/link';
import { ChevronDown, Heart, Menu, Search, ShoppingBag, User } from 'lucide-react';
import { PRIMARY_NAV_ITEMS } from '@/constants/navigation';
import { useUiPreviewStore } from '@/lib/store';
import { IconButton } from '@/components/ui/icon-button';
import { MegaMenu } from '@/components/navigation/mega-menu';
import { MobileMenu } from '@/components/navigation/mobile-menu';
import { SearchOverlay } from '@/components/navigation/search-overlay';
import { CartDrawer } from '@/components/cart/cart-drawer';
import { CartRevalidator } from '@/components/cart/commerce-provider';
import { cn } from '@/lib/utils';

export function Header() {
  const [megaOpen, setMegaOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const headerRef = React.useRef<HTMLElement>(null);
  const hoverOpenedAtRef = React.useRef<number>(0);

  const mobileMenuOpen = useUiPreviewStore((s) => s.mobileMenuOpen);
  const setMobileMenuOpen = useUiPreviewStore((s) => s.setMobileMenuOpen);
  const setSearchOpen = useUiPreviewStore((s) => s.setSearchOpen);
  const setCartDrawerOpen = useUiPreviewStore((s) => s.setCartDrawerOpen);
  const wishlistCount = useUiPreviewStore((s) => s.wishlistIds.length);
  const cartItems = useUiPreviewStore((s) => s.cartItems);
  const cartSummary = useUiPreviewStore((s) => s.cartSummary);
  const bagCount =
    cartSummary?.itemCount ?? cartItems.reduce((sum, item) => sum + item.quantity, 0);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  React.useEffect(() => {
    if (!megaOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMegaOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [megaOpen]);

  const handleShopHoverOpen = () => {
    if (!megaOpen) {
      hoverOpenedAtRef.current = Date.now();
      setMegaOpen(true);
    }
  };

  const handleShopClick = () => {
    // Check inside the functional updater so batched mouseenter + click never slam the menu shut.
    setMegaOpen((prev) => {
      if (prev && Date.now() - hoverOpenedAtRef.current < 500) {
        return true;
      }
      return !prev;
    });
  };

  return (
    <>
      <header
        ref={headerRef}
        data-slot="header"
        onMouseLeave={() => setMegaOpen(false)}
        className={cn(
          'sticky top-0 z-30 w-full border-b bg-ivory transition-colors duration-300',
          scrolled
            ? 'border-border-warm shadow-[0_2px_12px_rgba(25,23,22,0.04)]'
            : 'border-border-subtle',
        )}
      >
        <div className="mx-auto flex h-[var(--header-height)] max-w-[1440px] items-center justify-between px-4 sm:px-8 lg:px-12">
          {/* Left: Mobile Trigger + Desktop Nav */}
          <div className="flex flex-1 items-center gap-3">
            <div className="lg:hidden">
              <IconButton
                label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                aria-expanded={mobileMenuOpen}
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </IconButton>
            </div>

            <nav aria-label="Primary navigation" className="hidden lg:flex lg:items-center lg:gap-8">
              {PRIMARY_NAV_ITEMS.map((item) =>
                item.hasMegaMenu ? (
                  <button
                    key={item.href}
                    type="button"
                    aria-expanded={megaOpen}
                    onClick={handleShopClick}
                    onMouseEnter={handleShopHoverOpen}
                    className="inline-flex min-h-[44px] items-center gap-1 text-[0.75rem] font-medium uppercase tracking-[0.14em] text-charcoal transition-colors hover:text-burgundy cursor-pointer"
                  >
                    <span>{item.label}</span>
                    <ChevronDown
                      className={cn(
                        'h-3.5 w-3.5 transition-transform duration-200',
                        megaOpen && 'rotate-180',
                      )}
                      aria-hidden="true"
                    />
                  </button>
                ) : (
                  <Link
                    key={item.href}
                    href={item.href}
                    onMouseEnter={() => setMegaOpen(false)}
                    className="inline-flex min-h-[44px] items-center text-[0.75rem] font-medium uppercase tracking-[0.14em] text-charcoal transition-colors hover:text-burgundy"
                  >
                    {item.label}
                  </Link>
                ),
              )}
            </nav>
          </div>

          {/* Center: RANGOLI Wordmark */}
          <Link
            href="/"
            aria-label="RANGOLI home"
            className="flex flex-col items-center justify-center leading-none text-burgundy transition-opacity hover:opacity-85"
          >
            <span className="font-serif text-[1.4rem] tracking-[0.28em] sm:text-[1.65rem]">
              RANGOLI
            </span>
            <span className="mt-1 hidden text-[0.55rem] uppercase tracking-[0.34em] text-gold-ink sm:block">
              Sarees &amp; Textiles
            </span>
          </Link>

          {/* Right: Utility Icons */}
          <div className="flex flex-1 items-center justify-end gap-0.5 sm:gap-1">
            <button
              type="button"
              aria-label="Search saree catalogue"
              onClick={() => setSearchOpen(true)}
              className="hidden h-11 w-11 items-center justify-center text-charcoal transition-colors hover:bg-beige/80 hover:text-burgundy sm:inline-flex cursor-pointer"
            >
              <Search className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
            <Link
              href="/account"
              aria-label="My account"
              className="hidden h-11 w-11 items-center justify-center text-charcoal transition-colors hover:bg-beige/80 hover:text-burgundy sm:inline-flex"
            >
              <User className="h-[18px] w-[18px]" aria-hidden="true" />
            </Link>
            <Link
              href="/wishlist"
              aria-label={`Wishlist (${wishlistCount} saved)`}
              className="relative inline-flex h-11 w-11 items-center justify-center text-charcoal transition-colors hover:bg-beige/80 hover:text-burgundy"
            >
              <Heart className="h-[18px] w-[18px]" aria-hidden="true" />
              {wishlistCount > 0 ? (
                <span className="tabular-price absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-burgundy px-1 text-[0.6rem] font-medium text-ivory">
                  {wishlistCount}
                </span>
              ) : null}
            </Link>
            <button
              type="button"
              aria-label={`Open shopping bag (${bagCount} items)`}
              onClick={() => setCartDrawerOpen(true)}
              className="relative inline-flex h-11 w-11 items-center justify-center text-charcoal transition-colors hover:bg-beige/80 hover:text-burgundy cursor-pointer"
            >
              <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
              {bagCount > 0 ? (
                <span
                  data-testid="header-bag-count"
                  className="tabular-price absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-burgundy px-1 text-[0.6rem] font-medium text-ivory"
                >
                  {bagCount}
                </span>
              ) : null}
            </button>
          </div>
        </div>

        <MegaMenu open={megaOpen} onClose={() => setMegaOpen(false)} />
      </header>

      <MobileMenu
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        wishlistCount={wishlistCount}
        bagCount={bagCount}
        onOpenSearch={() => {
          setMobileMenuOpen(false);
          setSearchOpen(true);
        }}
        onOpenCart={() => {
          setMobileMenuOpen(false);
          setCartDrawerOpen(true);
        }}
      />

      <SearchOverlay />
      <CartDrawer />
      <CartRevalidator />
    </>
  );
}
