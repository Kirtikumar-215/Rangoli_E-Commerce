import Link from 'next/link';
import { SITE_CONFIG } from '@/config/site';

export function AnnouncementBar() {
  if (!SITE_CONFIG.announcement.enabled) return null;

  return (
    <div
      role="region"
      aria-label="Store announcement"
      data-slot="announcement-bar"
      className="on-dark flex min-h-[var(--announcement-height)] w-full items-center justify-center bg-burgundy-deep px-4 py-1.5 text-center text-[0.62rem] tracking-[0.1em] uppercase text-ivory/95 sm:text-[0.7rem] sm:tracking-[0.12em]"
    >
      <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5">
        <span>{SITE_CONFIG.announcement.message}</span>
        {SITE_CONFIG.announcement.href ? (
          <Link
            href={SITE_CONFIG.announcement.href}
            className="border-b border-gold/70 pb-px text-gold transition-colors hover:border-ivory hover:text-ivory"
          >
            {SITE_CONFIG.announcement.ctaLabel}
          </Link>
        ) : null}
      </p>
    </div>
  );
}
