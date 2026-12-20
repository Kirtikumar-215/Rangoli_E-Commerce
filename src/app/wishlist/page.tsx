import type { Metadata } from 'next';
import { AnnouncementBar } from '@/components/layout/announcement-bar';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { Container } from '@/components/ui/container';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { SectionHeading } from '@/components/ui/section-heading';
import { getAllStorefrontProducts } from '@/lib/commerce/catalog-adapter';
import { WishlistClient } from '@/components/products/wishlist-client';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Wishlist',
  description: 'Your saved sarees for comparison and quick movement to the shopping bag.',
};

export default async function WishlistPage() {
  const { products, source } = await getAllStorefrontProducts();

  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar />
      <Header />
      <main id="main-content" className="flex-1 py-12 lg:py-16">
        <Container className="space-y-8">
          <Breadcrumbs
            items={[
              { label: 'Home', href: '/' },
              { label: 'Wishlist' },
            ]}
          />
          <SectionHeading
            as="h1"
            eyebrow="Saved Edit"
            title="Wishlist"
            description="Keep favourite weaves close at hand. Authenticated wishlist sync connects directly to Supabase when credentials are supplied."
          />
          <WishlistClient products={products} source={source} />
        </Container>
      </main>
      <Footer />
    </div>
  );
}
