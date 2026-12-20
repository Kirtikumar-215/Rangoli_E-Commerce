import type { Metadata } from 'next';
import { AnnouncementBar } from '@/components/layout/announcement-bar';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { Container } from '@/components/ui/container';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { SectionHeading } from '@/components/ui/section-heading';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { getCheckoutPlatformStatus } from '@/lib/orders/order-service';
import { CheckoutClient } from '@/components/checkout/checkout-client';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Checkout',
  description:
    'Server-validated checkout with Indian address verification and Razorpay Test Mode integration foundation.',
};

export default async function CheckoutPage() {
  const ctx = await getAuthenticatedContext();
  const platform = getCheckoutPlatformStatus();

  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar />
      <Header />
      <main id="main-content" className="flex-1 py-12 lg:py-16">
        <Container className="space-y-8">
          <Breadcrumbs
            items={[
              { label: 'Home', href: '/' },
              { label: 'Shopping Bag', href: '/cart' },
              { label: 'Checkout' },
            ]}
          />
          <SectionHeading
            as="h1"
            eyebrow="Phase 5 · Secure Checkout"
            title="Checkout"
            description="All item prices, discounts, reservations, and payment signatures are verified server-side. Unknown shipping, GST, and COD policies remain explicitly pending client approval."
          />
          <CheckoutClient
            isAuthenticated={Boolean(ctx)}
            userEmail={ctx?.user.email ?? null}
            platformReady={platform.readyForLiveCheckout}
            razorpayMode={platform.razorpay.mode}
            configReason={platform.razorpay.reason}
          />
        </Container>
      </main>
      <Footer />
    </div>
  );
}
