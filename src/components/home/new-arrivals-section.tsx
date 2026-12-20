import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SAMPLE_NEW_ARRIVALS } from '@/constants/preview-catalog';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { ProductGrid } from '@/components/products/product-grid';
import { ProductCard } from '@/components/products/product-card';
import { Reveal } from '@/components/animations/reveal';

export function NewArrivalsSection() {
  return (
    <section
      aria-labelledby="new-arrivals-heading"
      className="border-b border-border-subtle bg-ivory py-20 lg:py-28"
    >
      <Container>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            headingId="new-arrivals-heading"
            eyebrow="Catalogue Preview · Sample Entries"
            title="New Arrivals"
            description="Illustrative sample cards demonstrating INR pricing, wishlist state, quick view, and 3D badges. Not real Rangoli stock or pricing."
          />
          <Link
            href="/shop"
            className="group inline-flex min-h-[44px] w-fit shrink-0 whitespace-nowrap items-center gap-2 border-b border-burgundy/40 text-[0.72rem] font-medium uppercase tracking-[0.16em] text-burgundy transition-colors hover:border-burgundy"
          >
            <span>Shop Catalogue</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>

        <Reveal className="mt-12" y={18}>
          <ProductGrid columns={4}>
            {SAMPLE_NEW_ARRIVALS.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </ProductGrid>
        </Reveal>
      </Container>
    </section>
  );
}
