'use client';

import * as React from 'react';
import { useUiPreviewStore } from '@/lib/store';
import type { ValidatedCartSummary } from '@/types/catalog';

/**
 * Automatically revalidates guest/client cart reference IDs against the server
 * (/api/cart/revalidate) so prices, stock availability, and 1-of-1 limits always
 * reflect authoritative server state.
 */
export function CartRevalidator() {
  const cartItems = useUiPreviewStore((s) => s.cartItems);
  const setCartSummary = useUiPreviewStore((s) => s.setCartSummary);
  const setCartRevalidating = useUiPreviewStore((s) => s.setCartRevalidating);

  React.useEffect(() => {
    if (cartItems.length === 0) {
      setCartSummary(null);
      return;
    }

    const controller = new AbortController();
    setCartRevalidating(true);

    fetch('/api/cart/revalidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: cartItems }),
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) return;
        const summary = (await res.json()) as ValidatedCartSummary;
        setCartSummary(summary);
      })
      .catch(() => {
        // Ignore abort errors on rapid quantity updates
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCartRevalidating(false);
        }
      });

    return () => controller.abort();
  }, [cartItems, setCartSummary, setCartRevalidating]);

  return null;
}
