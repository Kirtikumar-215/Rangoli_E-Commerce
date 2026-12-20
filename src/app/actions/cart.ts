'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { mergeCartLines } from '@/lib/commerce/merge';
import type { CartRefItem } from '@/types/catalog';

const cartItemInputSchema = z.object({
  productId: z.string().uuid(),
  productSlug: z.string().trim().min(1).max(160),
  variantId: z.string().uuid(),
  quantity: z.number().int().min(1).max(20),
});

async function getOrCreateUserCartId(userId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data: existing } = await supabase
    .from('carts')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (existing?.id) return { supabase, cartId: existing.id as string };

  const { data: created, error } = await supabase
    .from('carts')
    .insert({ user_id: userId })
    .select('id')
    .single();

  if (error || !created) return null;
  return { supabase, cartId: created.id as string };
}

/**
 * Syncs a single variant quantity inside the authenticated customer's DB cart.
 * Uses RLS-bound server client (`auth.uid() = user_id`).
 */
export async function upsertAuthenticatedCartItemAction(
  rawInput: unknown,
): Promise<{ ok: boolean; error?: string }> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return { ok: false, error: 'Authentication required' };

  const parsed = cartItemInputSchema.safeParse(rawInput);
  if (!parsed.success) return { ok: false, error: 'Invalid cart item' };

  const handle = await getOrCreateUserCartId(ctx.user.id);
  if (!handle) return { ok: false, error: 'Cart unavailable' };

  // Enforce unique piece cap server-side via public-safe view
  const { data: variant } = await handle.supabase
    .from('product_variants_public')
    .select('is_unique_piece')
    .eq('id', parsed.data.variantId)
    .maybeSingle();

  if (!variant) return { ok: false, error: 'Variant not found' };

  const safeQty = variant.is_unique_piece ? 1 : parsed.data.quantity;

  const { error } = await handle.supabase
    .from('cart_items')
    .upsert(
      {
        cart_id: handle.cartId,
        variant_id: parsed.data.variantId,
        quantity: safeQty,
      },
      { onConflict: 'cart_id,variant_id' },
    );

  if (error) return { ok: false, error: 'Could not save cart item' };
  revalidatePath('/cart');
  return { ok: true };
}

export async function removeAuthenticatedCartItemAction(
  variantId: string,
): Promise<{ ok: boolean; error?: string }> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return { ok: false, error: 'Authentication required' };
  if (!z.string().uuid().safeParse(variantId).success) {
    return { ok: false, error: 'Invalid variant ID' };
  }

  const handle = await getOrCreateUserCartId(ctx.user.id);
  if (!handle) return { ok: false, error: 'Cart unavailable' };

  const { error } = await handle.supabase
    .from('cart_items')
    .delete()
    .eq('cart_id', handle.cartId)
    .eq('variant_id', variantId);

  if (error) return { ok: false, error: 'Could not remove item' };
  revalidatePath('/cart');
  return { ok: true };
}

/**
 * Merges guest cart items into the authenticated customer's DB cart post-login
 * without duplicating variants and enforcing one-of-one limits.
 */
export async function mergeGuestCartAction(
  rawGuestItems: unknown,
): Promise<{ ok: boolean; mergedCount: number; error?: string }> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return { ok: false, mergedCount: 0, error: 'Authentication required' };

  const parsed = z.array(cartItemInputSchema).max(50).safeParse(rawGuestItems);
  if (!parsed.success) return { ok: false, mergedCount: 0, error: 'Invalid guest items' };

  const handle = await getOrCreateUserCartId(ctx.user.id);
  if (!handle) return { ok: false, mergedCount: 0, error: 'Cart unavailable' };

  const { data: existingRows } = await handle.supabase
    .from('cart_items')
    .select('variant_id, quantity')
    .eq('cart_id', handle.cartId);

  const authItems: CartRefItem[] = (existingRows ?? []).map((r) => ({
    productId: '',
    productSlug: '',
    variantId: r.variant_id as string,
    quantity: Number(r.quantity),
  }));

  const variantIds = Array.from(
    new Set([...parsed.data.map((i) => i.variantId), ...authItems.map((i) => i.variantId)]),
  );

  const maxMap: Record<string, number> = {};
  if (variantIds.length > 0) {
    const { data: vRows } = await handle.supabase
      .from('product_variants_public')
      .select('id, is_unique_piece')
      .in('id', variantIds);
    for (const v of vRows ?? []) {
      maxMap[v.id as string] = v.is_unique_piece ? 1 : 20;
    }
  }

  const merged = mergeCartLines(parsed.data, authItems, maxMap);
  for (const item of merged) {
    if (maxMap[item.variantId] === undefined) continue;
    await handle.supabase.from('cart_items').upsert(
      {
        cart_id: handle.cartId,
        variant_id: item.variantId,
        quantity: item.quantity,
      },
      { onConflict: 'cart_id,variant_id' },
    );
  }

  revalidatePath('/cart');
  return { ok: true, mergedCount: merged.length };
}
