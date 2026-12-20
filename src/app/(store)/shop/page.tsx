import type { Metadata } from 'next';
import { Container } from '@/components/ui/container';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { SectionHeading } from '@/components/ui/section-heading';
import { CatalogueClient } from '@/components/products/catalogue-client';
import { queryCatalogue } from '@/lib/commerce/catalog-adapter';
import type { CatalogueSortOption } from '@/types/catalog';

export const metadata: Metadata = {
  title: 'Shop Sarees',
  description:
    'Browse, search, filter, and sort RANGOLI sarees across silk, cotton, designer, bridal, party wear, and traditional weaves.',
  alternates: { canonical: '/shop' },
};

interface ShopSearchParams {
  q?: string;
  category?: string;
  collection?: string;
  fabric?: string;
  color?: string;
  occasion?: string;
  minPrice?: string;
  maxPrice?: string;
  availability?: string;
  has3d?: string;
  sort?: string;
  page?: string;
}

const VALID_SORTS: CatalogueSortOption[] = [
  'featured',
  'newest',
  'price_asc',
  'price_desc',
];

function parsePositiveNum(raw?: string): number | undefined {
  if (!raw) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<ShopSearchParams>;
}) {
  const sp = await searchParams;
  const sort: CatalogueSortOption = VALID_SORTS.includes(sp.sort as CatalogueSortOption)
    ? (sp.sort as CatalogueSortOption)
    : 'featured';

  const result = await queryCatalogue({
    q: sp.q,
    category: sp.category,
    collection: sp.collection,
    fabric: sp.fabric,
    color: sp.color,
    occasion: sp.occasion,
    minPrice: parsePositiveNum(sp.minPrice),
    maxPrice: parsePositiveNum(sp.maxPrice),
    availability: sp.availability === 'in_stock' ? 'in_stock' : 'all',
    has3d: sp.has3d === 'true',
    sort,
    page: Math.max(1, parseInt(sp.page ?? '1', 10) || 1),
    pageSize: 6,
  });

  return (
    <section className="py-12 lg:py-20">
      <Container className="space-y-8">
        <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Shop' }]} />
        <SectionHeading
          as="h1"
          eyebrow={result.source === 'supabase' ? 'Live Catalogue' : 'Catalogue Preview'}
          title="Saree Catalogue"
          description="Search, filter by weave, colour, occasion, price, availability, or 3D readiness, and share filtered views via URL."
        />
        <CatalogueClient result={result} basePath="/shop" />
      </Container>
    </section>
  );
}
