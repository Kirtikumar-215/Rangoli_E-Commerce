import * as React from 'react';
import { formatINR, getDiscountPercent } from '@/lib/money';
import { cn } from '@/lib/utils';

export interface PriceDisplayProps {
  pricePaise: number;
  mrpPaise?: number;
  showDecimals?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function PriceDisplay({
  pricePaise,
  mrpPaise,
  showDecimals = false,
  size = 'md',
  className,
}: PriceDisplayProps) {
  const discountPercent =
    mrpPaise !== undefined ? getDiscountPercent(mrpPaise, pricePaise) : null;

  return (
    <div
      data-slot="price-display"
      className={cn('tabular-price flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5', className)}
    >
      <span
        className={cn(
          'font-medium text-charcoal',
          size === 'sm' && 'text-sm',
          size === 'md' && 'text-[0.95rem]',
          size === 'lg' && 'text-xl',
        )}
      >
        {formatINR(pricePaise, showDecimals)}
      </span>
      {discountPercent !== null && mrpPaise !== undefined ? (
        <>
          <span className="text-xs text-umber line-through">
            {formatINR(mrpPaise, showDecimals)}
          </span>
          <span className="text-[0.7rem] font-medium uppercase tracking-[0.08em] text-burgundy">
            {discountPercent}% off
          </span>
        </>
      ) : null}
    </div>
  );
}
