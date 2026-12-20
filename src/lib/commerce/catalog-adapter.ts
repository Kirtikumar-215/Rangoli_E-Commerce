import 'server-only';

import { isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  FEATURED_CATEGORIES,
  FEATURED_COLLECTIONS,
  PREVIEW_STOREFRONT_PRODUCTS,
} from '@/constants/preview-catalog';
import { buildValidatedCartSummary } from '@/lib/commerce/cart-math';
import type {
  AvailabilityStatus,
  CartRefItem,
  CatalogueFacets,
  CatalogueFilterState,
  CatalogueResult,
  StorefrontImage,
  StorefrontProduct,
  StorefrontVariant,
  ValidatedCartSummary,
} from '@/types/catalog';

/**
 * Dual-Mode Storefront Catalogue Adapter (Phase 4)
 * - Live Supabase mode: uses Phase 3 request-scoped anon client, `product_variants_public` view
 *   (no `cost_paise`), and `get_public_availability` RPC. Respects RLS.
 * - Preview mode: activated explicitly ONLY when Supabase env vars are missing.
 */

function deriveFacets(products: StorefrontProduct[]): CatalogueFacets {
  const catMap = new Map<string, string>();
  const colSet = new Set<string>();
  const fabrics = new Set<string>();
  const colors = new Set<string>();
  const occasions = new Set<string>();

  for (const p of products) {
    catMap.set(p.categorySlug, p.categoryName);
    for (const c of p.collectionSlugs) colSet.add(c);
    if (p.fabric) fabrics.add(p.fabric);
    if (p.occasion) occasions.add(p.occasion);
    for (const v of p.variants) colors.add(v.colorName);
  }

  return {
    categories: Array.from(catMap.entries()).map(([slug, name]) => ({ slug, name })),
    collections: FEATURED_COLLECTIONS.filter((c) => colSet.has(c.slug)).map((c) => ({
      slug: c.slug,
      name: c.title,
    })),
    fabrics: Array.from(fabrics).sort(),
    colors: Array.from(colors).sort(),
    occasions: Array.from(occasions).sort(),
  };
}

function getMinPrice(p: StorefrontProduct): number {
  if (p.variants.length === 0) return 0;
  return Math.min(...p.variants.map((v) => v.pricePaise));
}

function filterAndSortProducts(
  allProducts: StorefrontProduct[],
  filters: CatalogueFilterState,
): CatalogueResult {
  const pageSize = Math.min(Math.max(filters.pageSize ?? 12, 1), 48);
  const query = filters.q?.trim().toLowerCase() ?? '';

  const filtered = allProducts.filter((p) => {
    if (filters.category && p.categorySlug !== filters.category) return false;
    if (filters.collection && !p.collectionSlugs.includes(filters.collection)) {
      return false;
    }
    if (filters.fabric && p.fabric.toLowerCase() !== filters.fabric.toLowerCase()) {
      return false;
    }
    if (
      filters.occasion &&
      (p.occasion ?? '').toLowerCase() !== filters.occasion.toLowerCase()
    ) {
      return false;
    }
    if (
      filters.color &&
      !p.variants.some((v) => v.colorName.toLowerCase() === filters.color!.toLowerCase())
    ) {
      return false;
    }
    if (filters.has3d && !p.has3D) return false;
    if (
      filters.availability === 'in_stock' &&
      !p.variants.some((v) => v.availability !== 'out_of_stock')
    ) {
      return false;
    }

    const minP = getMinPrice(p) / 100;
    if (filters.minPrice !== undefined && minP < filters.minPrice) return false;
    if (filters.maxPrice !== undefined && minP > filters.maxPrice) return false;

    if (query) {
      const hay = [
        p.name,
        p.categoryName,
        p.fabric,
        p.weaveType ?? '',
        p.workType ?? '',
        p.occasion ?? '',
        p.description,
        ...p.variants.map((v) => `${v.sku} ${v.colorName}`),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  switch (filters.sort ?? 'featured') {
    case 'price_asc':
      sorted.sort((a, b) => getMinPrice(a) - getMinPrice(b));
      break;
    case 'price_desc':
      sorted.sort((a, b) => getMinPrice(b) - getMinPrice(a));
      break;
    case 'newest':
      sorted.sort(
        (a, b) =>
          Date.parse(b.publishedAt ?? '1970-01-01') -
          Date.parse(a.publishedAt ?? '1970-01-01'),
      );
      break;
    case 'featured':
    default:
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
      break;
  }

  const totalCount = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const page = Math.min(Math.max(filters.page ?? 1, 1), totalPages);
  const start = (page - 1) * pageSize;

  return {
    source: allProducts[0]?.source ?? (isSupabaseConfigured() ? 'supabase' : 'preview'),
    items: sorted.slice(start, start + pageSize),
    totalCount,
    page,
    pageSize,
    totalPages,
    facets: deriveFacets(allProducts),
    error: null,
  };
}

async function fetchSupabaseStorefrontProducts(): Promise<{
  products: StorefrontProduct[];
  error: string | null;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { products: [], error: 'Supabase client unavailable' };

  const [{ data: catRows }, { data: prodRows, error: prodErr }, { data: colMapRows }, { data: colRows }] =
    await Promise.all([
      supabase.from('categories').select('id, slug, name').eq('is_active', true),
      supabase
        .from('products')
        .select(
          'id, category_id, name, slug, description, fabric, weave_type, origin_region, zari_type, length_meters, blouse_included, blouse_notes, care_instructions, hsn_code, has_3d, glb_url, poster_3d_url, published_at',
        )
        .eq('status', 'active')
        .is('deleted_at', null),
      supabase.from('product_collections').select('product_id, collection_id'),
      supabase.from('collections').select('id, slug').eq('is_active', true),
    ]);

  if (prodErr) return { products: [], error: prodErr.message };
  if (!prodRows || prodRows.length === 0) return { products: [], error: null };

  const productIds = prodRows.map((p) => p.id as string);
  const [{ data: variantRows }, { data: imageRows }] = await Promise.all([
    supabase
      .from('product_variants_public')
      .select(
        'id, product_id, sku, color_name, color_hex, finish_label, mrp_paise, price_paise, is_unique_piece, is_active',
      )
      .in('product_id', productIds),
    supabase
      .from('product_images')
      .select('id, product_id, variant_id, storage_path, alt_text, shot_type, sort_order, is_primary')
      .in('product_id', productIds)
      .order('sort_order', { ascending: true }),
  ]);

  const catById = new Map(
    (catRows ?? []).map((c) => [c.id as string, { slug: c.slug as string, name: c.name as string }]),
  );
  const colSlugById = new Map((colRows ?? []).map((c) => [c.id as string, c.slug as string]));

  const colsByProduct = new Map<string, string[]>();
  for (const row of colMapRows ?? []) {
    const pid = row.product_id as string;
    const slug = colSlugById.get(row.collection_id as string);
    if (!slug) continue;
    const arr = colsByProduct.get(pid) ?? [];
    arr.push(slug);
    colsByProduct.set(pid, arr);
  }

  // Fetch bucketed public availability for each variant (hides exact internal counts)
  const availEntries = await Promise.all(
    (variantRows ?? []).map(async (v) => {
      const { data } = await supabase.rpc('get_public_availability', {
        p_variant_id: v.id as string,
      });
      const row = Array.isArray(data) ? data[0] : null;
      return [
        v.id as string,
        {
          online: (row?.online_status ?? 'out_of_stock') as AvailabilityStatus,
          inStore: row?.in_store_status === 'available_in_store',
        },
      ] as const;
    }),
  );
  const availMap = new Map(availEntries);

  const storageBase = process.env.NEXT_PUBLIC_SUPABASE_URL
    ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/`
    : '';

  const products: StorefrontProduct[] = prodRows.map((p) => {
    const pid = p.id as string;
    const cat = catById.get(p.category_id as string) ?? {
      slug: 'sarees',
      name: 'Sarees',
    };

    const variants: StorefrontVariant[] = (variantRows ?? [])
      .filter((v) => v.product_id === pid)
      .map((v) => {
        const av = availMap.get(v.id as string) ?? {
          online: 'out_of_stock' as AvailabilityStatus,
          inStore: false,
        };
        const isUnique = Boolean(v.is_unique_piece);
        return {
          id: v.id as string,
          productId: pid,
          sku: v.sku as string,
          colorName: v.color_name as string,
          colorHex: (v.color_hex as string | null) ?? '#4B1023',
          finishLabel: (v.finish_label as string | null) ?? null,
          mrpPaise: Number(v.mrp_paise),
          pricePaise: Number(v.price_paise),
          isUniquePiece: isUnique,
          availability: av.online,
          inStoreAvailable: av.inStore,
          maxOrderQuantity: av.online === 'out_of_stock' ? 0 : isUnique ? 1 : 10,
        };
      });

    const images: StorefrontImage[] = (imageRows ?? [])
      .filter((i) => i.product_id === pid)
      .map((i) => {
        const rawPath = i.storage_path as string;
        const url = rawPath.startsWith('http') || rawPath.startsWith('/')
          ? rawPath
          : `${storageBase}${rawPath}`;
        return {
          id: i.id as string,
          url,
          alt: i.alt_text as string,
          shotType: (i.shot_type as StorefrontImage['shotType']) ?? 'full_drape',
          variantId: (i.variant_id as string | null) ?? null,
          isPrimary: Boolean(i.is_primary),
          isTemporaryPreview: false,
        };
      });

    return {
      id: pid,
      slug: p.slug as string,
      name: p.name as string,
      categorySlug: cat.slug,
      categoryName: cat.name,
      collectionSlugs: colsByProduct.get(pid) ?? [],
      description: (p.description as string | null) ?? '',
      fabric: (p.fabric as string | null) ?? 'Silk',
      weaveType: (p.weave_type as string | null) ?? null,
      originRegion: (p.origin_region as string | null) ?? null,
      workType: (p.zari_type as string | null) ?? null,
      occasion: null,
      lengthMeters: p.length_meters !== null ? Number(p.length_meters) : null,
      blouseIncluded: Boolean(p.blouse_included),
      blouseNotes: (p.blouse_notes as string | null) ?? null,
      careInstructions: (p.care_instructions as string | null) ?? null,
      hsnCode: (p.hsn_code as string | null) ?? null,
      has3D: Boolean(p.has_3d),
      glbUrl: (p.glb_url as string | null) ?? null,
      poster3dUrl: (p.poster_3d_url as string | null) ?? null,
      featured: false,
      publishedAt: (p.published_at as string | null) ?? null,
      variants,
      images,
      isSamplePreview: false,
      source: 'supabase',
    };
  });

  return { products, error: null };
}

export async function getAllStorefrontProducts(): Promise<{
  source: 'supabase' | 'preview';
  products: StorefrontProduct[];
  error: string | null;
}> {
  if (!isSupabaseConfigured()) {
    return {
      source: 'preview',
      products: PREVIEW_STOREFRONT_PRODUCTS,
      error: null,
    };
  }
  const { products, error } = await fetchSupabaseStorefrontProducts();
  return { source: 'supabase', products, error };
}

export async function queryCatalogue(
  filters: CatalogueFilterState,
): Promise<CatalogueResult> {
  const { source, products, error } = await getAllStorefrontProducts();
  if (error) {
    return {
      source,
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: filters.pageSize ?? 12,
      totalPages: 1,
      facets: {
        categories: FEATURED_CATEGORIES.map((c) => ({ slug: c.slug, name: c.name })),
        collections: FEATURED_COLLECTIONS.map((c) => ({ slug: c.slug, name: c.title })),
        fabrics: [],
        colors: [],
        occasions: [],
      },
      error,
    };
  }
  return filterAndSortProducts(products, filters);
}

export async function getStorefrontProductBySlug(slug: string): Promise<{
  source: 'supabase' | 'preview';
  product: StorefrontProduct | null;
  related: StorefrontProduct[];
  error: string | null;
}> {
  const { source, products, error } = await getAllStorefrontProducts();
  if (error) return { source, product: null, related: [], error };

  const product = products.find((p) => p.slug === slug) ?? null;
  if (!product) return { source, product: null, related: [], error: null };

  const related = products
    .filter(
      (p) =>
        p.id !== product.id &&
        (p.categorySlug === product.categorySlug ||
          p.collectionSlugs.some((c) => product.collectionSlugs.includes(c))),
    )
    .slice(0, 4);

  return { source, product, related, error: null };
}

export async function revalidateCartServerSide(
  rawItems: CartRefItem[],
): Promise<ValidatedCartSummary> {
  const { source, products } = await getAllStorefrontProducts();
  return buildValidatedCartSummary(source, rawItems, products);
}
