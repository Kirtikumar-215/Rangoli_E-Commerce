import Image from 'next/image';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { SITE_CONFIG } from '@/config/site';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { buttonVariants } from '@/components/ui/button';
import { Reveal } from '@/components/animations/reveal';
import { cn } from '@/lib/utils';

export function StoreExperienceSection() {
  return (
    <section
      aria-labelledby="store-heading"
      className="border-b border-border-subtle bg-beige/45 py-20 lg:py-28"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="space-y-6 lg:order-2 lg:col-span-5">
            <SectionHeading
              headingId="store-heading"
              eyebrow="Physical Retail Store"
              title="Experience Drapes in Person"
              description="RANGOLI serves guests both online and at our physical retail store. Verified store address, visiting hours, and appointment details will appear here upon client confirmation."
            />

            <dl className="space-y-3 border-y border-border-warm py-5 text-sm">
              <div className="flex items-start gap-3">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-burgundy"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-gold-ink">
                    Location
                  </dt>
                  <dd className="text-charcoal">
                    {SITE_CONFIG.storeInfo.addressPlaceholder}
                  </dd>
                </div>
              </div>
              <div className="pl-7">
                <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-gold-ink">
                  Hours &amp; Telephone
                </dt>
                <dd className="text-umber">
                  {SITE_CONFIG.storeInfo.hoursPlaceholder} &middot;{' '}
                  {SITE_CONFIG.storeInfo.phonePlaceholder}
                </dd>
              </div>
            </dl>

            <Link
              href="/visit-store"
              className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}
            >
              Visit Store Details
            </Link>
          </Reveal>

          <Reveal delay={0.08} className="lg:order-1 lg:col-span-7">
            <div className="relative aspect-[16/10] w-full overflow-hidden border border-border-warm bg-beige">
              <Image
                src="/images/banners/store-experience.jpg"
                alt="Temporary architectural preview of a calm contemporary luxury Indian saree boutique with warm ivory walls and dark teak shelving"
                fill
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover"
              />
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
