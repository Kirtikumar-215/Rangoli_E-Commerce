import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { SareeCategory, SareeCollection } from '@/types/catalog';
import { cn } from '@/lib/utils';

export interface CollectionCardProps {
  item: SareeCategory | SareeCollection;
  variant?: 'category' | 'editorial';
  className?: string;
}

export function CollectionCard({
  item,
  variant = 'category',
  className,
}: CollectionCardProps) {
  const title = 'name' in item ? item.name : item.title;
  const caption = 'subtitle' in item ? item.subtitle : item.description;
  const eyebrow = 'eyebrow' in item ? item.eyebrow : undefined;

  if (variant === 'editorial') {
    return (
      <Link
        href={item.href}
        data-slot="collection-card"
        className={cn(
          'group flex h-full flex-col border border-border-warm bg-white transition-colors duration-300 hover:border-burgundy',
          className,
        )}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-beige">
          <Image
            src={item.image}
            alt={item.alt}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover transition-transform duration-700 ease-[var(--ease-silk)] group-hover:scale-[1.03]"
          />
        </div>
        <div className="flex flex-1 flex-col justify-between gap-4 p-6 sm:p-8">
          <div className="space-y-2">
            {eyebrow ? (
              <p className="text-[0.68rem] font-medium uppercase tracking-[0.2em] text-gold-ink">
                {eyebrow}
              </p>
            ) : null}
            <h3 className="font-serif text-2xl text-charcoal transition-colors group-hover:text-burgundy sm:text-[1.75rem]">
              {title}
            </h3>
            <p className="text-sm leading-relaxed text-umber">{caption}</p>
          </div>
          <span className="inline-flex items-center gap-2 text-[0.72rem] font-medium uppercase tracking-[0.16em] text-burgundy">
            <span>Explore Edit</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </span>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={item.href}
      data-slot="collection-card"
      className={cn('group flex flex-col gap-3', className)}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden border border-border-subtle bg-beige">
        <Image
          src={item.image}
          alt={item.alt}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 17vw"
          className="object-cover transition-transform duration-700 ease-[var(--ease-silk)] group-hover:scale-[1.04]"
        />
      </div>
      <div className="space-y-0.5">
        <h3 className="font-serif text-lg text-charcoal transition-colors group-hover:text-burgundy">
          {title}
        </h3>
        <p className="text-xs leading-snug text-umber">{caption}</p>
      </div>
    </Link>
  );
}
