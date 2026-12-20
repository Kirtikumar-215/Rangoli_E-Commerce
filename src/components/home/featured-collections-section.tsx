import { FEATURED_COLLECTIONS } from '@/constants/preview-catalog';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { CollectionCard } from '@/components/collections/collection-card';
import { Reveal } from '@/components/animations/reveal';

export function FeaturedCollectionsSection() {
  return (
    <section
      aria-labelledby="collections-heading"
      className="border-b border-border-subtle bg-beige/55 py-20 lg:py-28"
    >
      <Container>
        <div className="max-w-2xl">
          <SectionHeading
            headingId="collections-heading"
            eyebrow="Editorial Curations"
            title="Featured Collections"
            description="Distinct seasonal and heirloom edits curated to showcase texture, border composition, and drape."
          />
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-10">
          {FEATURED_COLLECTIONS.map((collection, idx) => (
            <Reveal key={collection.id} delay={idx * 0.08} className="h-full">
              <CollectionCard item={collection} variant="editorial" />
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
