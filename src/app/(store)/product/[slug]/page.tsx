import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getStorefrontProductBySlug } from '@/lib/commerce/catalog-adapter';
import { Container } from '@/components/ui/container';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { SectionHeading } from '@/components/ui/section-heading';
import { ProductGrid } from '@/components/products/product-grid';
import { ProductDetailClient } from '@/components/products/product-detail-client';
import { StorefrontProductCard } from '@/components/products/storefront-product-card';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await getStorefrontProductBySlug(slug);
  if (!product) {
    return { title: 'Saree Not Found' };
  }
  return {
    title: product.name,
    description: product.description,
    alternates: { canonical: `/product/${slug}` },
    openGraph: {
      title: product.name,
      description: product.description,
      images: product.images[0]?.url ? [{ url: product.images[0].url }] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { product, related, source } = await getStorefrontProductBySlug(slug);
  if (!product) notFound();

  return (
    <section className="py-10 lg:py-16">
      <Container className="space-y-12">
        <div className="space-y-4">
          <Breadcrumbs
            items={[
              { label: 'Home', href: '/' },
              { label: 'Shop', href: '/shop' },
              {
                label: product.categoryName,
                href: `/shop?category=${encodeURIComponent(product.categorySlug)}`,
              },
              { label: product.name },
            ]}
          />

          {source === 'preview' ? (
            <div className="border border-gold/50 bg-gold/10 px-4 py-2.5 text-xs text-charcoal">
              <strong className="font-medium text-burgundy">Preview Mode:</strong>{' '}
              Supabase cloud credentials are not configured. Displaying illustrative sample
              product data and temporary editorial imagery.
            </div>
          ) : null}
        </div>

        <ProductDetailClient product={product} />

        {related.length > 0 ? (
          <div className="space-y-8 border-t border-border-subtle pt-14">
            <SectionHeading
              eyebrow="You May Also Explore"
              title="Related Sarees"
              description={
                source === 'preview'
                  ? 'Illustrative suggestions drawn from the local sample catalogue.'
                  : undefined
              }
            />
            <ProductGrid columns={4}>
              {related.map((item) => (
                <StorefrontProductCard key={item.id} product={item} />
              ))}
            </ProductGrid>
          </div>
        ) : null}
      </Container>
    </section>
  );
}
