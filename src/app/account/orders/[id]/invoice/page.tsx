import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Container } from '@/components/ui/container';
import { getCustomerOrderById } from '@/lib/orders/order-service';
import { formatINR } from '@/lib/money';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Invoice Foundation',
};

export default async function OrderInvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const details = await getCustomerOrderById(id);
  if (!details) notFound();

  const { order, items } = details;
  const sellerGstin = process.env.RANGOLI_SELLER_GSTIN?.trim();

  return (
    <main className="min-h-screen bg-white py-12 text-charcoal">
      <Container width="narrow" className="space-y-8 border border-border-warm p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-warm pb-6">
          <div>
            <p className="font-serif text-3xl tracking-[0.22em] text-burgundy">RANGOLI</p>
            <p className="mt-1 text-xs text-umber">
              {sellerGstin
                ? `GSTIN: ${sellerGstin}`
                : 'Seller legal name & GSTIN pending client confirmation'}
            </p>
          </div>
          <div className="text-right text-xs">
            <p className="font-medium uppercase tracking-[0.14em] text-gold-ink">
              {order.tax_paise > 0 ? 'Tax Invoice' : 'Proforma Invoice (GST Pending)'}
            </p>
            <p className="mt-1 font-mono text-charcoal">
              {order.invoice_number ?? 'Draft — Pending Capture'}
            </p>
            <p className="text-umber">Order: {order.order_number}</p>
          </div>
        </div>

        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border-warm text-umber">
              <th className="py-2">Item / SKU</th>
              <th className="py-2">HSN</th>
              <th className="py-2 text-right">Qty</th>
              <th className="py-2 text-right">Unit</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {items.map((item) => (
              <tr key={item.id}>
                <td className="py-2.5">
                  <p className="font-medium text-charcoal">{item.product_name_snapshot}</p>
                  <p className="font-mono text-[0.68rem] text-umber">{item.sku_snapshot}</p>
                </td>
                <td className="py-2.5">{item.hsn_code_snapshot ?? 'Pending'}</td>
                <td className="py-2.5 text-right">{item.quantity}</td>
                <td className="tabular-price py-2.5 text-right">
                  {formatINR(item.unit_price_paise, true)}
                </td>
                <td className="tabular-price py-2.5 text-right">
                  {formatINR(item.line_total_paise, true)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ml-auto max-w-xs space-y-1.5 border-t border-border-warm pt-4 text-xs">
          <div className="flex justify-between">
            <span className="text-umber">Subtotal</span>
            <span className="tabular-price">{formatINR(order.subtotal_paise, true)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-umber">Discount</span>
            <span className="tabular-price">-{formatINR(order.discount_paise, true)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-umber">CGST / SGST / IGST</span>
            <span className="tabular-price">
              {formatINR(order.cgst_paise, true)} / {formatINR(order.sgst_paise, true)} /{' '}
              {formatINR(order.igst_paise, true)}
            </span>
          </div>
          <div className="flex justify-between border-t border-border-subtle pt-2 font-medium text-sm">
            <span>Total (INR)</span>
            <span className="tabular-price">{formatINR(order.total_paise, true)}</span>
          </div>
        </div>
      </Container>
    </main>
  );
}
