'use client';

import * as React from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { CatalogueResult, CatalogueSortOption } from '@/types/catalog';
import { StorefrontProductCard } from '@/components/products/storefront-product-card';
import { ProductGrid } from '@/components/products/product-grid';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { Badge } from '@/components/ui/badge';
import { ErrorState } from '@/components/ui/error-state';
import { cn } from '@/lib/utils';

export interface CatalogueClientProps {
  result: CatalogueResult;
  basePath?: string;
}

const PRICE_RANGES = [
  { label: 'Under ₹15,000', min: undefined, max: 15000 },
  { label: '₹15,000 – ₹25,000', min: 15000, max: 25000 },
  { label: '₹25,000 & Above', min: 25000, max: undefined },
] as const;

export function CatalogueClient({ result, basePath }: CatalogueClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mobileFilterOpen, setMobileFilterOpen] = React.useState(false);

  const currentPath = basePath ?? pathname;
  const q = searchParams.get('q') ?? '';
  const [prevQ, setPrevQ] = React.useState(q);
  const [searchInput, setSearchInput] = React.useState(q);

  if (q !== prevQ) {
    setPrevQ(q);
    setSearchInput(q);
  }

  const activeCategory = searchParams.get('category') ?? '';
  const activeCollection = searchParams.get('collection') ?? '';
  const activeFabric = searchParams.get('fabric') ?? '';
  const activeColor = searchParams.get('color') ?? '';
  const activeOccasion = searchParams.get('occasion') ?? '';
  const activeMinPrice = searchParams.get('minPrice') ?? '';
  const activeMaxPrice = searchParams.get('maxPrice') ?? '';
  const activeAvailability = searchParams.get('availability') ?? '';
  const activeHas3d = searchParams.get('has3d') === 'true';
  const activeSort = (searchParams.get('sort') ?? 'featured') as CatalogueSortOption;

  const updateParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    if (!('page' in patch)) next.delete('page');
    const qs = next.toString();
    router.push(qs ? `${currentPath}?${qs}` : currentPath, { scroll: false });
  };

  const clearAllFilters = () => {
    setSearchInput('');
    router.push(currentPath, { scroll: false });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({ q: searchInput.trim() || null });
  };

  const activeChips: Array<{ label: string; onRemove: () => void }> = [];
  if (q) activeChips.push({ label: `Search: "${q}"`, onRemove: () => updateParams({ q: null }) });
  if (activeCategory)
    activeChips.push({
      label: `Category: ${activeCategory}`,
      onRemove: () => updateParams({ category: null }),
    });
  if (activeCollection)
    activeChips.push({
      label: `Collection: ${activeCollection}`,
      onRemove: () => updateParams({ collection: null }),
    });
  if (activeFabric)
    activeChips.push({
      label: `Fabric: ${activeFabric}`,
      onRemove: () => updateParams({ fabric: null }),
    });
  if (activeColor)
    activeChips.push({
      label: `Colour: ${activeColor}`,
      onRemove: () => updateParams({ color: null }),
    });
  if (activeOccasion)
    activeChips.push({
      label: `Occasion: ${activeOccasion}`,
      onRemove: () => updateParams({ occasion: null }),
    });
  if (activeMinPrice || activeMaxPrice)
    activeChips.push({
      label: `Price: ₹${activeMinPrice || '0'} – ₹${activeMaxPrice || 'Any'}`,
      onRemove: () => updateParams({ minPrice: null, maxPrice: null }),
    });
  if (activeAvailability === 'in_stock')
    activeChips.push({
      label: 'In Stock Only',
      onRemove: () => updateParams({ availability: null }),
    });
  if (activeHas3d)
    activeChips.push({
      label: '3D Ready Only',
      onRemove: () => updateParams({ has3d: null }),
    });

  const filterPanel = (
    <div className="space-y-7 text-sm">
      {/* Category */}
      <div className="space-y-2.5 border-b border-border-subtle pb-6">
        <h3 className="text-[0.68rem] font-medium uppercase tracking-[0.2em] text-gold-ink">
          Category
        </h3>
        <div className="flex flex-col gap-1.5">
          {result.facets.categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() =>
                updateParams({
                  category: activeCategory === cat.slug ? null : cat.slug,
                })
              }
              className={cn(
                'flex min-h-[36px] items-center justify-between text-left transition-colors cursor-pointer',
                activeCategory === cat.slug
                  ? 'font-medium text-burgundy'
                  : 'text-umber hover:text-charcoal',
              )}
            >
              <span>{cat.name}</span>
              {activeCategory === cat.slug ? (
                <span aria-hidden="true" className="h-1.5 w-1.5 bg-burgundy" />
              ) : null}
            </button>
          ))}
        </div>
      </div>

      {/* Collection */}
      {result.facets.collections.length > 0 ? (
        <div className="space-y-2.5 border-b border-border-subtle pb-6">
          <h3 className="text-[0.68rem] font-medium uppercase tracking-[0.2em] text-gold-ink">
            Collection
          </h3>
          <div className="flex flex-col gap-1.5">
            {result.facets.collections.map((col) => (
              <button
                key={col.slug}
                type="button"
                onClick={() =>
                  updateParams({
                    collection: activeCollection === col.slug ? null : col.slug,
                  })
                }
                className={cn(
                  'flex min-h-[36px] items-center justify-between text-left transition-colors cursor-pointer',
                  activeCollection === col.slug
                    ? 'font-medium text-burgundy'
                    : 'text-umber hover:text-charcoal',
                )}
              >
                <span>{col.name}</span>
                {activeCollection === col.slug ? (
                  <span aria-hidden="true" className="h-1.5 w-1.5 bg-burgundy" />
                ) : null}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Fabric */}
      {result.facets.fabrics.length > 0 ? (
        <div className="space-y-2.5 border-b border-border-subtle pb-6">
          <h3 className="text-[0.68rem] font-medium uppercase tracking-[0.2em] text-gold-ink">
            Fabric
          </h3>
          <div className="flex flex-wrap gap-2">
            {result.facets.fabrics.map((fab) => (
              <button
                key={fab}
                type="button"
                onClick={() =>
                  updateParams({ fabric: activeFabric === fab ? null : fab })
                }
                className={cn(
                  'min-h-[36px] border px-3 text-xs transition-colors cursor-pointer',
                  activeFabric === fab
                    ? 'border-burgundy bg-burgundy text-ivory'
                    : 'border-border-warm bg-white text-charcoal hover:border-burgundy',
                )}
              >
                {fab}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Occasion */}
      {result.facets.occasions.length > 0 ? (
        <div className="space-y-2.5 border-b border-border-subtle pb-6">
          <h3 className="text-[0.68rem] font-medium uppercase tracking-[0.2em] text-gold-ink">
            Occasion
          </h3>
          <div className="flex flex-wrap gap-2">
            {result.facets.occasions.map((occ) => (
              <button
                key={occ}
                type="button"
                onClick={() =>
                  updateParams({ occasion: activeOccasion === occ ? null : occ })
                }
                className={cn(
                  'min-h-[36px] border px-3 text-xs transition-colors cursor-pointer',
                  activeOccasion === occ
                    ? 'border-burgundy bg-burgundy text-ivory'
                    : 'border-border-warm bg-white text-charcoal hover:border-burgundy',
                )}
              >
                {occ}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Colour */}
      {result.facets.colors.length > 0 ? (
        <div className="space-y-2.5 border-b border-border-subtle pb-6">
          <h3 className="text-[0.68rem] font-medium uppercase tracking-[0.2em] text-gold-ink">
            Colour
          </h3>
          <div className="flex flex-col gap-1.5">
            {result.facets.colors.map((clr) => (
              <button
                key={clr}
                type="button"
                onClick={() =>
                  updateParams({ color: activeColor === clr ? null : clr })
                }
                className={cn(
                  'flex min-h-[34px] items-center justify-between text-left text-xs transition-colors cursor-pointer',
                  activeColor === clr
                    ? 'font-medium text-burgundy'
                    : 'text-umber hover:text-charcoal',
                )}
              >
                <span>{clr}</span>
                {activeColor === clr ? (
                  <span aria-hidden="true" className="h-1.5 w-1.5 bg-burgundy" />
                ) : null}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Price */}
      <div className="space-y-2.5 border-b border-border-subtle pb-6">
        <h3 className="text-[0.68rem] font-medium uppercase tracking-[0.2em] text-gold-ink">
          Price Range (INR)
        </h3>
        <div className="flex flex-col gap-1.5">
          {PRICE_RANGES.map((range) => {
            const minStr = range.min !== undefined ? String(range.min) : '';
            const maxStr = range.max !== undefined ? String(range.max) : '';
            const isSelected = activeMinPrice === minStr && activeMaxPrice === maxStr;
            return (
              <button
                key={range.label}
                type="button"
                onClick={() =>
                  updateParams(
                    isSelected
                      ? { minPrice: null, maxPrice: null }
                      : { minPrice: minStr || null, maxPrice: maxStr || null },
                  )
                }
                className={cn(
                  'tabular-price flex min-h-[34px] items-center justify-between text-left text-xs transition-colors cursor-pointer',
                  isSelected
                    ? 'font-medium text-burgundy'
                    : 'text-umber hover:text-charcoal',
                )}
              >
                <span>{range.label}</span>
                {isSelected ? (
                  <span aria-hidden="true" className="h-1.5 w-1.5 bg-burgundy" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Availability & 3D Toggles */}
      <div className="space-y-3">
        <h3 className="text-[0.68rem] font-medium uppercase tracking-[0.2em] text-gold-ink">
          Availability &amp; View
        </h3>
        <label className="flex min-h-[36px] items-center gap-2.5 text-xs text-charcoal cursor-pointer">
          <input
            type="checkbox"
            checked={activeAvailability === 'in_stock'}
            onChange={(e) =>
              updateParams({ availability: e.target.checked ? 'in_stock' : null })
            }
            className="h-4 w-4 accent-burgundy"
          />
          <span>In stock only</span>
        </label>
        <label className="flex min-h-[36px] items-center gap-2.5 text-xs text-charcoal cursor-pointer">
          <input
            type="checkbox"
            checked={activeHas3d}
            onChange={(e) =>
              updateParams({ has3d: e.target.checked ? 'true' : null })
            }
            className="h-4 w-4 accent-burgundy"
          />
          <span>3D ready experience</span>
        </label>
      </div>

      {activeChips.length > 0 ? (
        <Button variant="outline" size="sm" fullWidth onClick={clearAllFilters}>
          Clear All Filters
        </Button>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Explicit Data Source Banner */}
      {result.source === 'preview' ? (
        <div
          role="note"
          className="flex flex-wrap items-center justify-between gap-3 border border-border-warm bg-beige/55 px-5 py-3 text-xs text-charcoal"
        >
          <p>
            <strong>Preview Mode:</strong> Supabase credentials are not configured, so
            clearly labelled sample preview entries are displayed. These are not live
            client inventory or prices.
          </p>
          <Badge variant="subtle">Sample Preview Data</Badge>
        </div>
      ) : null}

      {/* Top Toolbar: Search + Mobile Filter Trigger + Count + Sort */}
      <div className="flex flex-col gap-4 border-y border-border-subtle py-4 lg:flex-row lg:items-center lg:justify-between">
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          aria-label="Search sarees"
          className="flex flex-1 max-w-md items-center gap-2"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-umber"
              aria-hidden="true"
            />
            <label htmlFor="catalogue-search" className="sr-only">
              Search by name, SKU, fabric, colour, or occasion
            </label>
            <input
              id="catalogue-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, SKU, fabric, colour..."
              className="min-h-[44px] w-full border border-border-warm bg-white pl-9 pr-3 text-sm text-charcoal placeholder:text-umber/65 focus:border-burgundy focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm" className="min-h-[44px]">
            Search
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden min-h-[44px]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Filters{activeChips.length > 0 ? ` (${activeChips.length})` : ''}
            </span>
          </Button>

          <p className="tabular-price text-xs uppercase tracking-[0.14em] text-umber">
            {result.totalCount} {result.totalCount === 1 ? 'piece' : 'pieces'}
          </p>

          <div className="flex items-center gap-2">
            <label htmlFor="catalogue-sort" className="sr-only">
              Sort sarees
            </label>
            <select
              id="catalogue-sort"
              value={activeSort}
              onChange={(e) => updateParams({ sort: e.target.value })}
              className="min-h-[44px] border border-border-warm bg-white px-3 text-xs uppercase tracking-[0.1em] text-charcoal focus:border-burgundy focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Active Filter Chips */}
      {activeChips.length > 0 ? (
        <div
          aria-label="Active filters"
          className="flex flex-wrap items-center gap-2"
        >
          {activeChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.onRemove}
              className="inline-flex min-h-[34px] items-center gap-1.5 border border-burgundy/40 bg-white px-3 text-xs text-burgundy transition-colors hover:bg-burgundy hover:text-ivory cursor-pointer"
            >
              <span>{chip.label}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            onClick={clearAllFilters}
            className="min-h-[34px] px-2 text-xs uppercase tracking-[0.12em] text-umber underline underline-offset-4 hover:text-burgundy cursor-pointer"
          >
            Clear All
          </button>
        </div>
      ) : null}

      {/* Main Content Split */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <aside
          aria-label="Catalogue filters"
          className="hidden lg:col-span-3 lg:block"
        >
          {filterPanel}
        </aside>

        <div className="lg:col-span-9">
          {result.error ? (
            <ErrorState
              title="Catalogue temporarily unavailable"
              description={result.error}
            />
          ) : result.items.length === 0 ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 border border-border-warm bg-white p-10 text-center">
              <h2 className="font-serif text-2xl text-charcoal">
                No sarees match these filters
              </h2>
              <p className="max-w-md text-sm text-umber">
                Try removing a filter or searching by a broader weave, colour, or SKU.
              </p>
              <Button variant="primary" size="sm" onClick={clearAllFilters}>
                Clear All Filters
              </Button>
            </div>
          ) : (
            <div className="space-y-12">
              <ProductGrid columns={3}>
                {result.items.map((product) => (
                  <StorefrontProductCard key={product.id} product={product} />
                ))}
              </ProductGrid>

              {/* Pagination */}
              {result.totalPages > 1 ? (
                <nav
                  aria-label="Catalogue pagination"
                  className="flex items-center justify-center gap-3 border-t border-border-subtle pt-8"
                >
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={result.page <= 1}
                    onClick={() => updateParams({ page: String(result.page - 1) })}
                  >
                    Previous
                  </Button>
                  <span className="tabular-price px-3 text-xs uppercase tracking-[0.14em] text-umber">
                    Page {result.page} of {result.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={result.page >= result.totalPages}
                    onClick={() => updateParams({ page: String(result.page + 1) })}
                  >
                    Next
                  </Button>
                </nav>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <AnimatePresence>
        {mobileFilterOpen ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter sarees"
            className="fixed inset-0 z-50 lg:hidden"
          >
            <motion.button
              type="button"
              aria-label="Close filters"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileFilterOpen(false)}
              className="absolute inset-0 bg-burgundy-deep/60"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col bg-ivory shadow-2xl"
            >
              <div className="flex h-16 items-center justify-between border-b border-border-warm px-5">
                <span className="font-serif text-xl text-burgundy">Filters</span>
                <IconButton label="Close filters" onClick={() => setMobileFilterOpen(false)}>
                  <X className="h-5 w-5" aria-hidden="true" />
                </IconButton>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-6">{filterPanel}</div>
              <div className="border-t border-border-warm bg-white p-4">
                <Button fullWidth onClick={() => setMobileFilterOpen(false)}>
                  Show {result.totalCount} {result.totalCount === 1 ? 'Result' : 'Results'}
                </Button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

