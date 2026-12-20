import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AnnouncementBar } from '@/components/layout/announcement-bar';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { Container } from '@/components/ui/container';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { OrderCancelButton } from '@/components/orders/order-cancel-button';
import { getCustomerOrderById } from '@/lib/orders/order-service';
import { canCancelOrder } from '@/lib/orders/state-machine';
import { formatINR } from '@/lib/money';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Order Detail',
};

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const details = await getCustomerOrderById(id);
  if (!details) notFound();

  const { order, items, payments, shipments } = details;
  const cancellable = canCancelOrder(order.status);

  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar />
      <Header />
      <main id="main-content" className="flex-1 py-12 lg:py-16">
        <Container className="space-y-8">
          <Breadcrumbs
            items={[
              { label: 'Home', href: '/' },
              { label: 'My Account', href: '/account' },
              { label: 'Orders', href: '/account/orders' },
              { label: order.order_number },
            ]}
          />

          <div className="flex flex-col gap-4 border-b border-border-warm pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-3xl text-charcoal">
                  Order {order.order_number}
                </h1>
                <Badge variant="burgundy">{order.status.replace('_', ' ')}</Badge>
              </div>
              <p className="text-xs text-umber">
                Placed {new Date(order.placed_at).toLocaleString('en-IN')}
                {order.invoice_number ? ` · Invoice ${order.invoice_number}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/account/orders/${order.id}/invoice`}
                className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
              >
                Invoice Preview
              </Link>
              {cancellable ? <OrderCancelButton orderId={order.id} /> : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <section className="border border-border-warm bg-white p-6">
                <h2 className="font-serif text-xl text-charcoal">Item Snapshots</h2>
                <ul className="mt-4 divide-y divide-border-subtle">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-start justify-between gap-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-charcoal">
                          {item.product_name_snapshot}
                        </p>
                        <p className="text-xs text-umber">
                          SKU: <span className="font-mono">{item.sku_snapshot}</span>
                          {item.color_snapshot ? ` · ${item.color_snapshot}` : ''} · Qty{' '}
                          {item.quantity}
                        </p>
                      </div>
                      <p className="tabular-price font-medium text-charcoal">
                        {formatINR(item.line_total_paise)}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="border border-border-warm bg-white p-6">
                <h2 className="font-serif text-xl text-charcoal">Payment Attempts</h2>
                {payments.length === 0 ? (
                  <p className="mt-2 text-xs text-umber">No payment records logged yet.</p>
                ) : (
                  <ul className="mt-4 space-y-3 text-xs">
                    {payments.map((p) => (
                      <li
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-2 border border-border-subtle bg-ivory p-3"
                      >
                        <div>
                          <p className="font-mono text-charcoal">
                            {p.provider_order_id}
                            {p.provider_payment_id ? ` / ${p.provider_payment_id}` : ''}
                          </p>
                          <p className="text-umber">
                            Status: {p.status} · Verified:{' '}
                            {p.signature_verified ? 'Yes (HMAC)' : 'No'}
                          </p>
                        </div>
                        <span className="tabular-price font-medium text-charcoal">
                          {formatINR(p.amount_paise)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {shipments.length > 0 ? (
                <section className="border border-border-warm bg-white p-6">
                  <h2 className="font-serif text-xl text-charcoal">Shipment Timeline</h2>
                  <ul className="mt-4 space-y-2 text-xs">
                    {shipments.map((s) => (
                      <li key={s.id} className="border-l-2 border-gold pl-3">
                        <p className="font-medium text-charcoal">{s.status}</p>
                        <p className="text-umber">
                          {s.courier_name ? `${s.courier_name} · ` : ''}
                          {s.awb_number ? `AWB ${s.awb_number} · ` : ''}
                          {new Date(s.occurred_at).toLocaleString('en-IN')}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>

            <aside className="space-y-6 lg:col-span-4">
              <div className="border border-border-warm bg-white p-6 text-xs space-y-3">
                <h2 className="font-serif text-xl text-charcoal">Summary</h2>
                <div className="flex justify-between">
                  <span className="text-umber">Subtotal</span>
                  <span className="tabular-price">{formatINR(order.subtotal_paise)}</span>
                </div>
                {order.discount_paise > 0 ? (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span className="tabular-price">-{formatINR(order.discount_paise)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between">
                  <span className="text-umber">Shipping</span>
                  <span className="tabular-price">{formatINR(order.shipping_paise)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-umber">GST</span>
                  <span className="tabular-price">{formatINR(order.tax_paise)}</span>
                </div>
                <div className="flex justify-between border-t border-border-subtle pt-3 text-sm font-medium text-charcoal">
                  <span>Total</span>
                  <span className="tabular-price font-serif text-xl">
                    {formatINR(order.total_paise)}
                  </span>
                </div>
              </div>

              <div className="border border-border-warm bg-white p-6 text-xs space-y-1">
                <h3 className="font-medium uppercase tracking-[0.14em] text-gold-ink">
                  Shipping Address
                </h3>
                <p className="font-medium text-charcoal">
                  {order.shipping_address_snapshot.fullName}
                </p>
                <p className="text-umber">{order.shipping_address_snapshot.addressLine1}</p>
                <p className="text-umber">
                  {order.shipping_address_snapshot.city},{' '}
                  {order.shipping_address_snapshot.state} –{' '}
                  {order.shipping_address_snapshot.pincode}
                </p>
              </div>
            </aside>
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
