import type { Metadata } from 'next';
import { Container } from '@/components/ui/container';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { SectionHeading } from '@/components/ui/section-heading';
import { BrandStorySection } from '@/components/home/brand-story-section';

export const metadata: Metadata = {
  title: 'Our Story',
  description: 'Heritage textile story & policy overview shell for RANGOLI.',
};

export default function AboutPage() {
  return (
    <>
      <section className="border-b border-border-subtle bg-ivory py-12 lg:py-20">
        <Container className="space-y-8">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Our Story' }]} />
          <SectionHeading
            as="h1"
            eyebrow="About RANGOLI"
            title="Craft, Clarity & Quiet Luxury"
            description="Official brand history, founder narrative, and artisan partnerships will be published here once approved by the client (Q-01). No fictional heritage claims are included in Phase 2."
          />
        </Container>
      </section>

      <BrandStorySection />

      <section id="policies" className="bg-beige/40 py-16 lg:py-20">
        <Container width="narrow" className="space-y-4">
          <h2 className="font-serif text-3xl text-charcoal">Legal &amp; Store Policies</h2>
          <p className="text-sm leading-relaxed text-umber">
            Privacy Policy (DPDP Act 2023), Terms of Service, Shipping &amp; Delivery,
            Returns &amp; Exchanges, and Grievance Officer disclosures are pending verified
            client legal entity inputs (Q-02, Q-08). Dedicated policy routes publish prior
            to production launch.
          </p>
        </Container>
      </section>
    </>
  );
}
