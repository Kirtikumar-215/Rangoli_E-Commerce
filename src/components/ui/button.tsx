import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium tracking-[0.06em] uppercase text-[0.75rem] transition-colors duration-300 ease-[var(--ease-silk)] disabled:pointer-events-none disabled:opacity-50 min-h-[44px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy',
  {
    variants: {
      variant: {
        primary:
          'bg-burgundy text-ivory border border-burgundy hover:bg-burgundy-deep hover:border-burgundy-deep',
        secondary:
          'bg-ivory text-charcoal border border-border-warm hover:bg-beige hover:border-charcoal/40',
        gold: 'bg-gold text-burgundy-deep border border-gold hover:bg-gold-soft hover:border-gold-soft focus-visible:outline-gold',
        outline:
          'bg-transparent text-burgundy border border-burgundy hover:bg-burgundy hover:text-ivory',
        'outline-light':
          'bg-transparent text-ivory border border-ivory/60 hover:bg-ivory hover:text-burgundy-deep focus-visible:outline-gold',
        ghost:
          'bg-transparent text-charcoal border border-transparent hover:bg-beige/70',
      },
      size: {
        sm: 'px-4 py-2 min-h-[40px] text-[0.7rem]',
        md: 'px-7 py-3',
        lg: 'px-9 py-3.5 text-[0.8rem]',
      },
      fullWidth: {
        true: 'w-full',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({
  className,
  variant,
  size,
  fullWidth,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      data-slot="button"
      className={cn(buttonVariants({ variant, size, fullWidth }), className)}
      {...props}
    />
  );
}
