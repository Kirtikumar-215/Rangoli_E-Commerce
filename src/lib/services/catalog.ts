import 'server-only';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  catalogQuerySchema,
  slugSchema,
  uuidSchema,
  type CatalogQueryInput,
} from '@/lib/validation/catalog';
import type {
  CategoryRow,
  CollectionRow,
  ProductImageRow,
  ProductRow,
  ProductVariantPublicRow,
} from '@/types/database';

/**
 * Typed Server-Side Product & Catalogue Services (Phase 3)
 * Uses request-scoped anon Supabase client so PostgreSQL RLS enforces visibility.
 * STRICTLY SEPARATED from Phase 2 preview data (`src/constants/preview-catalog.ts`).
 */

export interface ServiceResult<T> {
  configured: boolean;
  data: T;
  error: string | null;
}

export async function listCategories(): Promise<ServiceResult<CategoryRow[]>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { configured: false, data: [], error: null };

  const { data, error } = await supabase
    .from('categories')
    .select(
      'id, parent_id, name, slug, description, image_url, seo_title, seo_description, sort_order, is_active',
    )
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error) return { configured: true, data: [], error: error.message };
  return { configured: true, data: (data ?? []) as CategoryRow[], error: null };
}

export async function listCollections(): Promise<ServiceResult<CollectionRow[]>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { configured: false, data: [], error: null };

  const { data, error } = await supabase
    .from('collections')
    .select(
      'id, name, slug, eyebrow, description, banner_url, starts_at, ends_at, is_featured, is_active, sort_order',
    )
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error) return { configured: true, data: [], error: error.message };
  return { configured: true, data: (data ?? []) as CollectionRow[], error: null };
}

export async function listProducts(
  rawQuery?: Partial<CatalogQueryInput>,
): Promise<ServiceResult<ProductRow[]>> {
  const parsed = catalogQuerySchema.parse(rawQuery ?? {});
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { configured: false, data: [], error: null };

  let query = supabase
    .from('products')
    .select(
      'id, category_id, name, slug, status, description, weave_story, fabric, weave_type, origin_region, zari_type, motif, border_details, pallu_details, length_meters, blouse_included, blouse_notes, pre_stitched, weight_class, translucency, care_instructions, authenticity_note, hsn_code, gst_rate_bps, has_3d, glb_url, glb_mobile_url, poster_3d_url, published_at, created_at, updated_at',
    )
    .eq('status', 'active')
    .is('deleted_at', null);

  if (parsed.fabric) {
    query = query.ilike('fabric', parsed.fabric);
  }
  if (parsed.has3d) {
    query = query.eq('has_3d', true);
  }
  if (parsed.search) {
    query = query.textSearch('search_vector', parsed.search, { type: 'websearch' });
  }
  if (parsed.sort === 'name_asc') {
    query = query.order('name', { ascending: true });
  } else {
    query = query.order('published_at', { ascending: false, nullsFirst: false });
  }

  const { data, error } = await query.range(
    parsed.offset,
    parsed.offset + parsed.limit - 1,
  );

  if (error) return { configured: true, data: [], error: error.message };
  return { configured: true, data: (data ?? []) as ProductRow[], error: null };
}

export interface ProductDetailPayload {
  product: ProductRow;
  variants: ProductVariantPublicRow[];
  images: ProductImageRow[];
}

export async function getProductBySlug(
  rawSlug: string,
): Promise<ServiceResult<ProductDetailPayload | null>> {
  const slug = slugSchema.parse(rawSlug);
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { configured: false, data: null, error: null };

  const { data: product, error: prodErr } = await supabase
    .from('products')
    .select(
      'id, category_id, name, slug, status, description, weave_story, fabric, weave_type, origin_region, zari_type, motif, border_details, pallu_details, length_meters, blouse_included, blouse_notes, pre_stitched, weight_class, translucency, care_instructions, authenticity_note, hsn_code, gst_rate_bps, has_3d, glb_url, glb_mobile_url, poster_3d_url, published_at, created_at, updated_at',
    )
    .eq('slug', slug)
    .eq('status', 'active')
    .is('deleted_at', null)
    .maybeSingle();

  if (prodErr) return { configured: true, data: null, error: prodErr.message };
  if (!product) return { configured: true, data: null, error: null };

  // Public safe view excludes cost_paise!
  const [{ data: variants }, { data: images }] = await Promise.all([
    supabase
      .from('product_variants_public')
      .select(
        'id, product_id, sku, color_name, color_hex, finish_label, mrp_paise, price_paise, weight_grams, is_unique_piece, is_active',
      )
      .eq('product_id', product.id)
      .order('price_paise', { ascending: true }),
    supabase
      .from('product_images')
      .select(
        'id, product_id, variant_id, storage_path, alt_text, shot_type, sort_order, is_primary, verified_authentic',
      )
      .eq('product_id', product.id)
      .order('sort_order', { ascending: true }),
  ]);

  return {
    configured: true,
    data: {
      product: product as ProductRow,
      variants: (variants ?? []) as ProductVariantPublicRow[],
      images: (images ?? []) as ProductImageRow[],
    },
    error: null,
  };
}

export async function getProductImages(
  rawProductId: string,
): Promise<ServiceResult<ProductImageRow[]>> {
  const productId = uuidSchema.parse(rawProductId);
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { configured: false, data: [], error: null };

  const { data, error } = await supabase
    .from('product_images')
    .select(
      'id, product_id, variant_id, storage_path, alt_text, shot_type, sort_order, is_primary, verified_authentic',
    )
    .eq('product_id', productId)
    .order('sort_order', { ascending: true });

  if (error) return { configured: true, data: [], error: error.message };
  return { configured: true, data: (data ?? []) as ProductImageRow[], error: null };
}

export async function searchProducts(
  term: string,
  limit = 12,
): Promise<ServiceResult<ProductRow[]>> {
  return listProducts({ search: term, limit });
}
