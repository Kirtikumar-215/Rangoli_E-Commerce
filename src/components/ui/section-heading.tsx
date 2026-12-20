import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  tone?: 'light' | 'dark';
  as?: 'h1' | 'h2' | 'h3';
  headingId?: string;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  tone = 'light',
  as: HeadingTag = 'h2',
  headingId,
  className,
}: SectionHeadingProps) {
  return (
    <div
      data-slot="section-heading"
      className={cn(
        'flex flex-col gap-3',
        align === 'center' && 'items-center text-center',
        className,
      )}
    >
      {eyebrow ? (
        <p
          className={cn(
            'text-[0.7rem] font-medium uppercase tracking-[0.22em]',
            tone === 'light' ? 'text-gold-ink' : 'text-gold',
          )}
        >
          {eyebrow}
        </p>
      ) : null}
      <HeadingTag
        id={headingId}
        className={cn(
          'font-serif font-normal tracking-[-0.01em] text-balance',
          HeadingTag === 'h1'
            ? 'text-[clamp(2.25rem,4.5vw,3.75rem)] leading-[1.08]'
            : 'text-[clamp(1.75rem,3vw,2.75rem)] leading-[1.15]',
          tone === 'light' ? 'text-charcoal' : 'text-ivory',
        )}
      >
        {title}
      </HeadingTag>
      {description ? (
        <p
          className={cn(
            'max-w-[60ch] text-[0.9375rem] leading-[1.68]',
            tone === 'light' ? 'text-umber' : 'text-ivory/80',
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
