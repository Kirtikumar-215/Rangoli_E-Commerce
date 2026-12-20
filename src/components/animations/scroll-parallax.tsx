'use client';

import * as React from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { cn } from '@/lib/utils';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export interface ScrollParallaxProps {
  children: React.ReactNode;
  className?: string;
  offsetY?: number;
}

/**
 * GSAP ScrollTrigger parallax wrapper for editorial imagery.
 * Automatically disables motion when user prefers reduced motion.
 */
export function ScrollParallax({
  children,
  className,
  offsetY = 36,
}: ScrollParallaxProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const innerRef = React.useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (!innerRef.current || !containerRef.current) return;
        gsap.fromTo(
          innerRef.current,
          { y: -offsetY / 2 },
          {
            y: offsetY / 2,
            ease: 'none',
            scrollTrigger: {
              trigger: containerRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: containerRef },
  );

  return (
    <div ref={containerRef} className={cn('relative overflow-hidden', className)}>
      <div ref={innerRef} className="h-full w-full will-change-transform">
        {children}
      </div>
    </div>
  );
}
