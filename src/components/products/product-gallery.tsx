'use client';

import * as React from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import type { StorefrontImage } from '@/types/catalog';
import { IconButton } from '@/components/ui/icon-button';
import { cn } from '@/lib/utils';

export interface ProductGalleryProps {
  images: StorefrontImage[];
  productName: string;
  activeImageId: string | null;
  onSelectImage: (id: string) => void;
}

const SHOT_LABEL: Record<StorefrontImage['shotType'], string> = {
  full_drape: 'Full Drape',
  pallu: 'Pallu',
  border: 'Border',
  blouse: 'Blouse',
  macro: 'Weave Macro',
  detail: 'Detail',
  model: 'Editorial',
};

export function ProductGallery({
  images,
  productName,
  activeImageId,
  onSelectImage,
}: ProductGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = React.useState(false);

  const safeImages = React.useMemo(
    () =>
      images.length > 0
        ? images
        : [
            {
              id: 'fallback',
              url: '/images/products/sample-01-burgundy.jpg',
              alt: productName,
              shotType: 'full_drape' as const,
              variantId: null,
              isPrimary: true,
              isTemporaryPreview: true,
            },
          ],
    [images, productName],
  );

  const activeIndex = Math.max(
    0,
    safeImages.findIndex((img) => img.id === activeImageId),
  );
  const current = safeImages[activeIndex] ?? safeImages[0]!;

  const goPrev = React.useCallback(() => {
    const prevIdx = (activeIndex - 1 + safeImages.length) % safeImages.length;
    const prev = safeImages[prevIdx];
    if (prev) onSelectImage(prev.id);
  }, [activeIndex, safeImages, onSelectImage]);

  const goNext = React.useCallback(() => {
    const nextIdx = (activeIndex + 1) % safeImages.length;
    const next = safeImages[nextIdx];
    if (next) onSelectImage(next.id);
  }, [activeIndex, safeImages, onSelectImage]);

  React.useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowLeft' && safeImages.length > 1) goPrev();
      if (e.key === 'ArrowRight' && safeImages.length > 1) goNext();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxOpen, safeImages.length, goPrev, goNext]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col-reverse gap-4 sm:flex-row">
        {/* Thumbnail Strip */}
        {safeImages.length > 1 ? (
          <div
            role="list"
            aria-label="Product gallery thumbnails"
            className="flex gap-3 overflow-x-auto pb-1 sm:w-20 sm:shrink-0 sm:flex-col sm:overflow-visible sm:pb-0"
          >
            {safeImages.map((img, idx) => {
              const selected = img.id === current.id;
              return (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => onSelectImage(img.id)}
                  aria-label={`View image ${idx + 1}: ${SHOT_LABEL[img.shotType]}`}
                  aria-pressed={selected}
                  className={cn(
                    'relative aspect-[3/4] w-16 shrink-0 overflow-hidden border bg-beige transition-colors sm:w-full cursor-pointer',
                    selected
                      ? 'border-burgundy ring-1 ring-burgundy'
                      : 'border-border-subtle opacity-75 hover:opacity-100 hover:border-border-warm',
                  )}
                >
                  <Image
                    src={img.url}
                    alt={img.alt}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Main Portrait Image */}
        <div className="relative aspect-[3/4] w-full flex-1 overflow-hidden border border-border-warm bg-beige">
          <Image
            src={current.url}
            alt={current.alt}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 48vw"
            className="object-cover"
          />

          <div className="pointer-events-none absolute left-3 top-3 bg-ivory/90 px-2.5 py-1 text-[0.65rem] font-medium uppercase tracking-[0.14em] text-charcoal">
            {SHOT_LABEL[current.shotType]}
          </div>

          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label={`Enlarge ${productName} image`}
            className="absolute bottom-3 right-3 inline-flex min-h-[44px] items-center gap-2 border border-border-warm bg-ivory/95 px-3.5 text-[0.68rem] font-medium uppercase tracking-[0.14em] text-charcoal transition-colors hover:bg-white hover:text-burgundy cursor-pointer"
          >
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
            <span>Zoom</span>
          </button>

          {safeImages.length > 1 ? (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={goPrev}
                className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center bg-ivory/85 text-charcoal transition-colors hover:bg-white hover:text-burgundy cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={goNext}
                className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center bg-ivory/85 text-charcoal transition-colors hover:bg-white hover:text-burgundy cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          ) : null}
        </div>
      </div>

      {/* Accessible Lightbox Modal */}
      <AnimatePresence>
        {lightboxOpen ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${productName} enlarged image viewer`}
            data-slot="product-lightbox"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
          >
            <motion.button
              type="button"
              aria-label="Close enlarged view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLightboxOpen(false)}
              className="absolute inset-0 bg-burgundy-deep/90"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              className="relative flex h-[86vh] w-full max-w-4xl flex-col items-center justify-center gap-3"
            >
              <div className="flex w-full items-center justify-between text-ivory">
                <p className="text-xs uppercase tracking-[0.16em]">
                  {SHOT_LABEL[current.shotType]} · {activeIndex + 1} / {safeImages.length}
                </p>
                <IconButton
                  label="Close enlarged view"
                  onClick={() => setLightboxOpen(false)}
                  className="text-ivory hover:bg-ivory/15 hover:text-ivory"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </IconButton>
              </div>

              <div className="relative h-full w-full overflow-hidden border border-gold/30 bg-charcoal">
                <Image
                  src={current.url}
                  alt={current.alt}
                  fill
                  sizes="90vw"
                  className="object-contain"
                />

                {safeImages.length > 1 ? (
                  <>
                    <button
                      type="button"
                      aria-label="Previous image"
                      onClick={goPrev}
                      className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center bg-ivory/90 text-charcoal hover:bg-white cursor-pointer"
                    >
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next image"
                      onClick={goNext}
                      className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center bg-ivory/90 text-charcoal hover:bg-white cursor-pointer"
                    >
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </>
                ) : null}
              </div>

              {current.isTemporaryPreview ? (
                <p className="text-xs text-ivory/75">
                  Temporary preview image — high-resolution client photography connects in staging.
                </p>
              ) : null}
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
