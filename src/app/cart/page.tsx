import type { Metadata } from 'next';
import { AnnouncementBar } from '@/components/layout/announcement-bar';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { Container } from '@/components/ui/container';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { SectionHeading } from '@/components/ui/section-heading';
import { CartPageClient } from '@/components/cart/cart-page-client';

export const metadata: Metadata = {
  title: 'Shopping Bag',
  description: 'Review your selected sarees with server-revalidated INR prices and availability.',
};

export default function CartPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar />
      <Header />
      <main id="main-content" className="flex-1 py-12 lg:py-16">
        <Container className="space-y-8">
          <Breadcrumbs
            items={[
              { label: 'Home', href: '/' },
              { label: 'Shopping Bag' },
            ]}
          />
          <SectionHeading
            as="h1"
            eyebrow="Bag & Revalidation"
            title="Shopping Bag"
            description="Guest selections persist locally while prices, discounts, and one-of-one stock rules are verified server-side. Checkout and Razorpay payments arrive in Phase 5."
          />
          <CartPageClient />
        </Container>
      </main>
      <Footer />
    </div>
  );
}
