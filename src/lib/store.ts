'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { CartRefItem, ValidatedCartSummary } from '@/types/catalog';

interface CommerceUiState {
  // Persisted guest reference IDs ONLY (never prices, discounts, or availability!)
  wishlistIds: string[];
  cartItems: CartRefItem[];

  // Server-revalidated cart summary (populated by /api/cart/revalidate)
  cartSummary: ValidatedCartSummary | null;
  cartRevalidating: boolean;

  // Ephemeral UI chrome state
  mobileMenuOpen: boolean;
  cartDrawerOpen: boolean;
  searchOpen: boolean;
  quickViewProductId: string | null;

  toggleWishlist: (productId: string) => void;
  setWishlistIds: (ids: string[]) => void;

  addCartItem: (item: CartRefItem, maxQty?: number) => void;
  updateCartQuantity: (variantId: string, quantity: number, maxQty?: number) => void;
  removeCartItem: (variantId: string) => void;
  setCartItems: (items: CartRefItem[]) => void;
  clearCart: () => void;

  setCartSummary: (summary: ValidatedCartSummary | null) => void;
  setCartRevalidating: (loading: boolean) => void;

  setMobileMenuOpen: (open: boolean) => void;
  setCartDrawerOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setQuickViewProductId: (id: string | null) => void;
}

export const useUiPreviewStore = create<CommerceUiState>()(
  persist(
    (set) => ({
      wishlistIds: [],
      cartItems: [],
      cartSummary: null,
      cartRevalidating: false,
      mobileMenuOpen: false,
      cartDrawerOpen: false,
      searchOpen: false,
      quickViewProductId: null,

      toggleWishlist: (productId) =>
        set((state) => ({
          wishlistIds: state.wishlistIds.includes(productId)
            ? state.wishlistIds.filter((item) => item !== productId)
            : [...state.wishlistIds, productId],
        })),

      setWishlistIds: (ids) => set({ wishlistIds: Array.from(new Set(ids)) }),

      addCartItem: (item, maxQty) =>
        set((state) => {
          if (item.quantity <= 0 || maxQty === 0) return state;
          const cap = maxQty !== undefined ? Math.max(0, maxQty) : 20;
          const existing = state.cartItems.find((i) => i.variantId === item.variantId);
          if (existing) {
            const nextQty = Math.min(existing.quantity + item.quantity, cap);
            return {
              cartItems: state.cartItems.map((i) =>
                i.variantId === item.variantId ? { ...i, quantity: nextQty } : i,
              ),
            };
          }
          return {
            cartItems: [
              ...state.cartItems,
              { ...item, quantity: Math.min(Math.max(1, item.quantity), cap) },
            ],
          };
        }),

      updateCartQuantity: (variantId, quantity, maxQty) =>
        set((state) => {
          if (quantity <= 0) {
            return {
              cartItems: state.cartItems.filter((i) => i.variantId !== variantId),
            };
          }
          const cap = maxQty !== undefined ? Math.max(1, maxQty) : 20;
          return {
            cartItems: state.cartItems.map((i) =>
              i.variantId === variantId
                ? { ...i, quantity: Math.min(Math.floor(quantity), cap) }
                : i,
            ),
          };
        }),

      removeCartItem: (variantId) =>
        set((state) => ({
          cartItems: state.cartItems.filter((i) => i.variantId !== variantId),
        })),

      setCartItems: (items) => set({ cartItems: items }),
      clearCart: () => set({ cartItems: [], cartSummary: null }),

      setCartSummary: (summary) => set({ cartSummary: summary }),
      setCartRevalidating: (loading) => set({ cartRevalidating: loading }),

      setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
      setCartDrawerOpen: (open) => set({ cartDrawerOpen: open }),
      setSearchOpen: (open) => set({ searchOpen: open }),
      setQuickViewProductId: (id) => set({ quickViewProductId: id }),
    }),
    {
      name: 'rangoli_guest_commerce_v1',
      storage: createJSONStorage(() => localStorage),
      // Persist ONLY non-sensitive IDs & requested quantities (never prices or UI modals!)
      partialize: (state) => ({
        wishlistIds: state.wishlistIds,
        cartItems: state.cartItems,
      }),
    },
  ),
);
