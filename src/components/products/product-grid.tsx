import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ProductGridProps extends React.HTMLAttributes<HTMLDivElement> {
  columns?: 2 | 3 | 4;
}

export function ProductGrid({
  className,
  columns = 4,
  ...props
}: ProductGridProps) {
  return (
    <div
      data-slot="product-grid"
      className={cn(
        'grid gap-x-5 gap-y-10 sm:gap-x-7',
        columns === 2 && 'grid-cols-1 sm:grid-cols-2',
        columns === 3 && 'grid-cols-2 lg:grid-cols-3',
        columns === 4 && 'grid-cols-2 lg:grid-cols-4',
        className,
      )}
      {...props}
    />
  );
}
