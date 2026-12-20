import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/config/site';
import { Container } from '@/components/ui/container';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { SectionHeading } from '@/components/ui/section-heading';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Customer care and grievance contact placeholder page for RANGOLI.',
};

export default function ContactPage() {
  return (
    <section className="py-12 lg:py-20">
      <Container width="narrow" className="space-y-10">
        <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Contact' }]} />
        <SectionHeading
          as="h1"
          eyebrow="Client Care"
          title="Contact RANGOLI"
          description="Verified phone, email, and Grievance Officer contact details will be populated from client inputs (Q-02, Q-11) — zero fabricated contact info is displayed."
        />
        <dl className="grid grid-cols-1 gap-6 border border-border-warm bg-white p-8 sm:grid-cols-2">
          <div>
            <dt className="text-[0.68rem] uppercase tracking-[0.18em] text-gold-ink">
              Email
            </dt>
            <dd className="mt-1 text-sm text-charcoal">
              {SITE_CONFIG.storeInfo.emailPlaceholder}
            </dd>
          </div>
          <div>
            <dt className="text-[0.68rem] uppercase tracking-[0.18em] text-gold-ink">
              Telephone
            </dt>
            <dd className="mt-1 text-sm text-charcoal">
              {SITE_CONFIG.storeInfo.phonePlaceholder}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[0.68rem] uppercase tracking-[0.18em] text-gold-ink">
              Grievance Officer (Indian E-Commerce Rules)
            </dt>
            <dd className="mt-1 text-sm text-umber">
              [Grievance Officer Name, Email &amp; Address — Pending Client Input (Q-02)]
            </dd>
          </div>
        </dl>
      </Container>
    </section>
  );
}
