import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FEATURED_COLLECTIONS } from '@/constants/preview-catalog';
import { queryCatalogue } from '@/lib/commerce/catalog-adapter';
import { Container } from '@/components/ui/container';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { SectionHeading } from '@/components/ui/section-heading';
import { CatalogueClient } from '@/components/products/catalogue-client';
import type { CatalogueSortOption } from '@/types/catalog';

const VALID_SORTS: CatalogueSortOption[] = [
  'featured',
  'newest',
  'price_asc',
  'price_desc',
];

export function generateStaticParams() {
  return FEATURED_COLLECTIONS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const col = FEATURED_COLLECTIONS.find((c) => c.slug === slug);
  if (!col) return { title: 'Collection Not Found' };
  return {
    title: col.title,
    description: col.description,
    alternates: { canonical: `/collections/${slug}` },
  };
}

export default async function CollectionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    q?: string;
    sort?: string;
    fabric?: string;
    color?: string;
    occasion?: string;
    minPrice?: string;
    maxPrice?: string;
    availability?: string;
    has3d?: string;
    page?: string;
  }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const col = FEATURED_COLLECTIONS.find((c) => c.slug === slug);
  if (!col) notFound();

  const sort: CatalogueSortOption = VALID_SORTS.includes(sp.sort as CatalogueSortOption)
    ? (sp.sort as CatalogueSortOption)
    : 'featured';

  const parseNum = (raw?: string) => {
    if (!raw) return undefined;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  };

  const result = await queryCatalogue({
    collection: slug,
    q: sp.q,
    fabric: sp.fabric,
    color: sp.color,
    occasion: sp.occasion,
    minPrice: parseNum(sp.minPrice),
    maxPrice: parseNum(sp.maxPrice),
    availability: sp.availability === 'in_stock' ? 'in_stock' : 'all',
    has3d: sp.has3d === 'true',
    sort,
    page: Math.max(1, parseInt(sp.page ?? '1', 10) || 1),
    pageSize: 6,
  });

  return (
    <section className="py-12 lg:py-20">
      <Container className="space-y-8">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Collections', href: '/collections' },
            { label: col.title },
          ]}
        />
        <SectionHeading
          as="h1"
          eyebrow={col.eyebrow}
          title={col.title}
          description={col.description}
        />
        <CatalogueClient result={result} basePath={`/collections/${slug}`} />
      </Container>
    </section>
  );
}
