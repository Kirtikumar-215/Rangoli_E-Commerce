import Image from 'next/image';
import Link from 'next/link';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { buttonVariants } from '@/components/ui/button';
import { ScrollParallax } from '@/components/animations/scroll-parallax';
import { Reveal } from '@/components/animations/reveal';
import { cn } from '@/lib/utils';

export function BrandStorySection() {
  return (
    <section
      aria-labelledby="story-heading"
      className="border-b border-border-subtle bg-white py-20 lg:py-28"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6">
            <ScrollParallax className="aspect-[4/3] w-full border border-border-warm bg-beige">
              <Image
                src="/images/banners/craft-atelier.jpg"
                alt="Temporary editorial photograph of artisan hands guiding antique gold zari thread across burgundy silk warp on a wooden handloom"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="scale-105 object-cover"
              />
            </ScrollParallax>
          </div>

          <Reveal className="space-y-6 lg:col-span-6">
            <SectionHeading
              headingId="story-heading"
              eyebrow="Craft &amp; Provenance"
              title="Honouring Indian Textile Tradition"
              description="Across regions of India, woven sarees carry centuries of loom knowledge, border symbolism, and zari artistry. RANGOLI's digital home is designed to present genuine fabric detail, weave origin, and care guidance with quiet respect."
            />

            <div className="grid grid-cols-2 gap-6 border-y border-border-subtle py-6 text-sm">
              <div>
                <p className="font-serif text-xl text-burgundy">Multi-Weave</p>
                <p className="mt-1 text-xs leading-relaxed text-umber">
                  Supports silk, handloom cotton, organza, bridal, and heirloom weaves.
                </p>
              </div>
              <div>
                <p className="font-serif text-xl text-burgundy">Verified Story</p>
                <p className="mt-1 text-xs leading-relaxed text-umber">
                  Founder history and artisan provenance copy pending client input.
                </p>
              </div>
            </div>

            <Link
              href="/about"
              className={cn(buttonVariants({ variant: 'outline', size: 'md' }))}
            >
              Read Our Story
            </Link>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
