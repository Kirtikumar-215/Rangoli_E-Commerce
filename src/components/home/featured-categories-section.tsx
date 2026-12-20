import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { FEATURED_CATEGORIES } from '@/constants/preview-catalog';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { CollectionCard } from '@/components/collections/collection-card';
import { Reveal } from '@/components/animations/reveal';

export function FeaturedCategoriesSection() {
  return (
    <section
      aria-labelledby="categories-heading"
      className="border-b border-border-subtle bg-ivory py-20 lg:py-28"
    >
      <Container>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            headingId="categories-heading"
            eyebrow="Shop by Weave &amp; Occasion"
            title="Featured Categories"
            description="Explore the six foundational saree silhouettes supported across the RANGOLI storefront."
          />
          <Link
            href="/shop"
            className="group inline-flex min-h-[44px] w-fit shrink-0 whitespace-nowrap items-center gap-2 border-b border-burgundy/40 text-[0.72rem] font-medium uppercase tracking-[0.16em] text-burgundy transition-colors hover:border-burgundy"
          >
            <span>View All Categories</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-6">
          {FEATURED_CATEGORIES.map((category, idx) => (
            <Reveal key={category.id} delay={idx * 0.05} y={16}>
              <CollectionCard item={category} variant="category" />
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
