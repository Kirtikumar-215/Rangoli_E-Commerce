import { describe, expect, it } from 'vitest';
import { formatINR, getDiscountPercent } from '@/lib/money';

describe('INR money helpers', () => {
  it('formats paise using Indian lakh/crore grouping', () => {
    expect(formatINR(2450000)).toBe('₹24,500');
    expect(formatINR(12450000)).toBe('₹1,24,500');
    expect(formatINR(100000000)).toBe('₹10,00,000');
  });

  it('supports decimal output when explicitly requested', () => {
    expect(formatINR(2450050, true)).toBe('₹24,500.50');
  });

  it('throws on non-finite values', () => {
    expect(() => formatINR(Number.NaN)).toThrow(RangeError);
    expect(() => formatINR(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });

  it('computes discount percentage accurately and returns null when no discount', () => {
    expect(getDiscountPercent(2850000, 2450000)).toBe(14);
    expect(getDiscountPercent(1950000, 1950000)).toBeNull();
    expect(getDiscountPercent(1000000, 1200000)).toBeNull();
    expect(getDiscountPercent(0, 500000)).toBeNull();
  });
});
