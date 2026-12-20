import { NextResponse } from 'next/server';
import { z } from 'zod';
import { revalidateCartServerSide } from '@/lib/commerce/catalog-adapter';

const cartRefItemSchema = z.object({
  productId: z.string().trim().min(1).max(120),
  productSlug: z.string().trim().min(1).max(160),
  variantId: z.string().trim().min(1).max(120),
  quantity: z.number().int().min(1).max(20),
});

const requestSchema = z.object({
  items: z.array(cartRefItemSchema).max(50),
});

/**
 * Authoritative Server-Side Cart Revalidation Endpoint.
 * Accepts ONLY product/variant IDs + requested quantities.
 * Returns server-computed INR prices, discounts, availability, 1-of-1 limits & totals.
 * Never trusts client-provided prices, totals, or stock status!
 */
export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid cart payload', details: parsed.error.issues },
      { status: 400 },
    );
  }

  const summary = await revalidateCartServerSide(parsed.data.items);
  return NextResponse.json(summary, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
