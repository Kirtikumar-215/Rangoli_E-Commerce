import type { Metadata } from 'next';
import { HeroSection } from '@/components/home/hero-section';
import { FeaturedCategoriesSection } from '@/components/home/featured-categories-section';
import { FeaturedCollectionsSection } from '@/components/home/featured-collections-section';
import { NewArrivalsSection } from '@/components/home/new-arrivals-section';
import { BrandStorySection } from '@/components/home/brand-story-section';
import { ThreeDTeaserSection } from '@/components/home/three-d-teaser-section';
import { StoreExperienceSection } from '@/components/home/store-experience-section';
import { NewsletterSection } from '@/components/home/newsletter-section';

export const metadata: Metadata = {
  title: 'RANGOLI — Heritage Indian Sarees & Contemporary Drapes',
  description:
    'Explore the Phase 2 design system preview for RANGOLI, a luxury Indian saree ecommerce platform with progressive 3D readiness and physical store integration.',
};

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <FeaturedCategoriesSection />
      <FeaturedCollectionsSection />
      <NewArrivalsSection />
      <BrandStorySection />
      <ThreeDTeaserSection />
      <StoreExperienceSection />
      <NewsletterSection />
    </>
  );
}
