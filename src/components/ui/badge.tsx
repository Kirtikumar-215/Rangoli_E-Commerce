import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 border px-2.5 py-1 text-[0.65rem] font-medium uppercase tracking-[0.14em] leading-none whitespace-nowrap',
  {
    variants: {
      variant: {
        neutral: 'border-border-warm bg-ivory/95 text-charcoal',
        burgundy: 'border-burgundy bg-burgundy text-ivory',
        gold: 'border-gold/70 bg-burgundy-deep/90 text-gold',
        subtle: 'border-border-subtle bg-beige text-umber',
        success: 'border-success/30 bg-success/10 text-success',
        warning: 'border-warning/35 bg-warning/10 text-warning',
        error: 'border-error/35 bg-error/10 text-error',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}
