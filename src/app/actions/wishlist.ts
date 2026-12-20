'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { mergeWishlistIds } from '@/lib/commerce/merge';

async function getOrCreateUserWishlistId(userId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data: existing } = await supabase
    .from('wishlists')
    .select('id')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (existing?.id) return { supabase, wishlistId: existing.id as string };

  const { data: created, error } = await supabase
    .from('wishlists')
    .insert({ user_id: userId, name: 'Saved Sarees' })
    .select('id')
    .single();

  if (error || !created) return null;
  return { supabase, wishlistId: created.id as string };
}

export async function toggleAuthenticatedWishlistAction(
  variantId: string,
): Promise<{ ok: boolean; saved?: boolean; error?: string }> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return { ok: false, error: 'Authentication required' };
  if (!z.string().uuid().safeParse(variantId).success) {
    return { ok: false, error: 'Invalid variant ID' };
  }

  const handle = await getOrCreateUserWishlistId(ctx.user.id);
  if (!handle) return { ok: false, error: 'Wishlist unavailable' };

  const { data: existing } = await handle.supabase
    .from('wishlist_items')
    .select('id')
    .eq('wishlist_id', handle.wishlistId)
    .eq('variant_id', variantId)
    .maybeSingle();

  if (existing?.id) {
    await handle.supabase.from('wishlist_items').delete().eq('id', existing.id);
    revalidatePath('/wishlist');
    return { ok: true, saved: false };
  }

  const { error } = await handle.supabase.from('wishlist_items').insert({
    wishlist_id: handle.wishlistId,
    variant_id: variantId,
  });

  if (error) return { ok: false, error: 'Could not save wishlist item' };
  revalidatePath('/wishlist');
  return { ok: true, saved: true };
}

export async function mergeGuestWishlistAction(
  rawGuestVariantIds: unknown,
): Promise<{ ok: boolean; mergedCount: number; error?: string }> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return { ok: false, mergedCount: 0, error: 'Authentication required' };

  const parsed = z.array(z.string().uuid()).max(100).safeParse(rawGuestVariantIds);
  if (!parsed.success) {
    return { ok: false, mergedCount: 0, error: 'Invalid wishlist IDs' };
  }

  const handle = await getOrCreateUserWishlistId(ctx.user.id);
  if (!handle) return { ok: false, mergedCount: 0, error: 'Wishlist unavailable' };

  const { data: existing } = await handle.supabase
    .from('wishlist_items')
    .select('variant_id')
    .eq('wishlist_id', handle.wishlistId);

  const authIds = (existing ?? []).map((r) => r.variant_id as string);
  const merged = mergeWishlistIds(parsed.data, authIds);

  for (const variantId of merged) {
    if (authIds.includes(variantId)) continue;
    await handle.supabase.from('wishlist_items').upsert(
      {
        wishlist_id: handle.wishlistId,
        variant_id: variantId,
      },
      { onConflict: 'wishlist_id,variant_id' },
    );
  }

  revalidatePath('/wishlist');
  return { ok: true, mergedCount: merged.length };
}
