import type { Metadata } from 'next';
import { Container } from '@/components/ui/container';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { SectionHeading } from '@/components/ui/section-heading';
import { CollectionCard } from '@/components/collections/collection-card';
import { FEATURED_COLLECTIONS } from '@/constants/preview-catalog';

export const metadata: Metadata = {
  title: 'Collections (Preview)',
  description: 'Editorial collection showcase shell for RANGOLI.',
};

export default function CollectionsPage() {
  return (
    <section className="py-12 lg:py-20">
      <Container className="space-y-10">
        <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Collections' }]} />
        <SectionHeading
          as="h1"
          eyebrow="Curated Edits"
          title="Collections"
          description="Seasonal and heirloom edits will be managed via the admin dashboard once Phase 3 & 4 connect Supabase."
        />
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-10">
          {FEATURED_COLLECTIONS.map((collection) => (
            <CollectionCard key={collection.id} item={collection} variant="editorial" />
          ))}
        </div>
      </Container>
    </section>
  );
}
