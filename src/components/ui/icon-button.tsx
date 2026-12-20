import * as React from 'react';
import { cn } from '@/lib/utils';

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  tone?: 'light' | 'dark';
}

export function IconButton({
  className,
  label,
  tone = 'light',
  type = 'button',
  children,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      data-slot="icon-button"
      className={cn(
        'inline-flex h-11 w-11 shrink-0 items-center justify-center transition-colors duration-200 cursor-pointer disabled:pointer-events-none disabled:opacity-50',
        tone === 'light'
          ? 'text-charcoal hover:bg-beige/80 hover:text-burgundy focus-visible:outline-burgundy'
          : 'text-ivory hover:bg-white/10 hover:text-gold focus-visible:outline-gold',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
