import type { Metadata } from 'next';
import Link from 'next/link';
import { AnnouncementBar } from '@/components/layout/announcement-bar';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { Container } from '@/components/ui/container';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { SectionHeading } from '@/components/ui/section-heading';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { isSupabaseConfigured } from '@/lib/env';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { getCustomerOrders } from '@/lib/orders/order-service';
import { formatINR } from '@/lib/money';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Order History',
};

export default async function OrdersPage() {
  const configured = isSupabaseConfigured();
  const ctx = configured ? await getAuthenticatedContext() : null;
  const orders = ctx ? await getCustomerOrders() : [];

  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar />
      <Header />
      <main id="main-content" className="flex-1 py-12 lg:py-16">
        <Container width="narrow" className="space-y-8">
          <Breadcrumbs
            items={[
              { label: 'Home', href: '/' },
              { label: 'My Account', href: '/account' },
              { label: 'Orders' },
            ]}
          />
          <SectionHeading
            as="h1"
            eyebrow="Customer Account"
            title="Order History"
            description="Orders are strictly isolated by account ownership via Supabase PostgreSQL Row Level Security."
          />

          {!configured ? (
            <div className="space-y-4 border border-gold/50 bg-gold/10 p-6 text-sm text-charcoal">
              <Badge variant="neutral">Supabase Pending Configuration</Badge>
              <p className="text-xs leading-relaxed text-umber">
                Live customer order history requires authorized Supabase staging/production
                credentials (`Q-15`). No fabricated order records are displayed.
              </p>
              <Link href="/shop" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}>
                Browse Catalogue
              </Link>
            </div>
          ) : !ctx ? (
            <div className="space-y-4 border border-border-warm bg-white p-6 text-sm">
              <p className="text-umber">Sign in to view your orders and invoices.</p>
              <Link href="/account" className={cn(buttonVariants({ variant: 'primary' }))}>
                Sign In
              </Link>
            </div>
          ) : orders.length === 0 ? (
            <div className="space-y-4 border border-border-warm bg-white p-8 text-center">
              <p className="font-serif text-2xl text-charcoal">No orders placed yet</p>
              <Link href="/shop" className={cn(buttonVariants({ variant: 'primary' }))}>
                Explore Sarees
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {orders.map((order) => (
                <li
                  key={order.id}
                  className="flex flex-col gap-3 border border-border-warm bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-medium text-charcoal">
                        {order.order_number}
                      </span>
                      <Badge variant="neutral">{order.status.replace('_', ' ')}</Badge>
                    </div>
                    <p className="text-xs text-umber">
                      Placed {new Date(order.placed_at).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="tabular-price font-serif text-xl text-charcoal">
                      {formatINR(order.total_paise)}
                    </span>
                    <Link
                      href={`/account/orders/${order.id}`}
                      className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
                    >
                      View Details
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Container>
      </main>
      <Footer />
    </div>
  );
}
