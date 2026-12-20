import type { Metadata } from 'next';
import { StoreExperienceSection } from '@/components/home/store-experience-section';
import { Container } from '@/components/ui/container';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';

export const metadata: Metadata = {
  title: 'Visit Store',
  description: 'Physical retail store experience overview for RANGOLI.',
};

export default function VisitStorePage() {
  return (
    <>
      <div className="border-b border-border-subtle bg-ivory pt-10 pb-4">
        <Container>
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Visit Store' }]} />
        </Container>
      </div>
      <StoreExperienceSection />
    </>
  );
}
