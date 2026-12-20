/**
 * INR currency formatting strictly using Indian numbering system (en-IN).
 * All prices are stored in integer paise (Rs. 1 = 100 paise) to avoid floating-point drift.
 */
const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrFormatterWithDecimals = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(paise: number, showDecimals = false): string {
  if (!Number.isFinite(paise)) {
    throw new RangeError('Amount in paise must be a finite number');
  }
  const rupees = paise / 100;
  return showDecimals
    ? inrFormatterWithDecimals.format(rupees)
    : inrFormatter.format(rupees);
}

export function getDiscountPercent(mrpPaise: number, pricePaise: number): number | null {
  if (mrpPaise <= 0 || pricePaise >= mrpPaise) return null;
  return Math.round(((mrpPaise - pricePaise) / mrpPaise) * 100);
}
