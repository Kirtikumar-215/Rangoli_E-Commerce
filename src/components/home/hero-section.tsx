'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'motion/react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function HeroSection() {
  return (
    <section
      aria-label="Featured RANGOLI collection"
      className="on-dark relative flex min-h-[560px] w-full items-end overflow-hidden bg-burgundy-deep sm:min-h-[640px] lg:min-h-[calc(100svh-var(--header-height)-var(--announcement-height))] lg:max-h-[880px] lg:items-center"
    >
      <Image
        src="/images/banners/hero-editorial-desktop.jpg"
        alt="Temporary editorial preview of a deep burgundy silk saree with antique gold zari woven pallu draped in a sunlit heritage sandstone courtyard"
        fill
        priority
        quality={85}
        sizes="100vw"
        className="object-cover object-[72%_center] sm:object-center"
      />

      {/* Refined directional gradient protecting typography legibility on both mobile and desktop */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-burgundy-deep/92 via-burgundy-deep/75 to-burgundy-deep/52 lg:bg-gradient-to-r lg:from-burgundy-deep/88 lg:via-burgundy-deep/52 lg:to-transparent"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-[560px] space-y-6"
        >
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.26em] text-gold">
            RANGOLI &middot; Indian Saree House
          </p>
          <h1 className="font-serif text-[clamp(2.5rem,5.4vw,4.6rem)] font-normal leading-[1.03] tracking-[-0.015em] text-ivory text-balance">
            Woven in Heritage, Draped for Today
          </h1>
          <p className="max-w-[46ch] text-[0.95rem] leading-[1.7] text-ivory/85 sm:text-base">
            Curated silk, handloom cotton, and ceremonial sarees presented with editorial
            clarity, tactile craftsmanship detail, and progressive 3D readiness.
          </p>
          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Link
              href="/collections"
              className={cn(buttonVariants({ variant: 'gold', size: 'lg' }))}
            >
              Shop Collection
            </Link>
            <Link
              href="/about"
              className={cn(buttonVariants({ variant: 'outline-light', size: 'lg' }))}
            >
              Explore Rangoli
            </Link>
          </div>
          <p className="text-[0.68rem] tracking-[0.06em] text-ivory/65">
            Temporary editorial preview imagery — to be replaced with genuine client
            photography.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
