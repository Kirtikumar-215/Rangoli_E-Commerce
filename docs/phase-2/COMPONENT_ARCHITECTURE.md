# Component Architecture — RANGOLI (Phase 2)

**Last Updated:** 2026-12-19

---

## 1. Server vs. Client Boundary Strategy
- **Server Components by Default:** Layout shells, `AnnouncementBar`, `Footer`, `FeaturedCategoriesSection`, `FeaturedCollectionsSection`, `NewArrivalsSection`, `StoreExperienceSection`, `CollectionCard`, `SectionHeading`, `Container`, `Badge`, `PriceDisplay`, `Breadcrumbs`, `LoadingState`, `ErrorState`.
- **Scoped Client Components (`'use client'`):** Only interactive UI leaves requiring browser APIs, events, animation lifecycles, or Zustand UI preview state:
  - `Header`, `MegaMenu`, `MobileMenu`
  - `ProductCard`, `QuickViewModal`
  - `HeroSection`, `NewsletterSection`
  - `Reveal`, `ScrollParallax`
  - `Progressive3DViewer`, `ViewerErrorBoundary`, `SareeStage` (dynamically imported with `ssr: false`!)

---

## 2. Complete Component Inventory

| Group | Component | Path | Responsibility |
| :--- | :--- | :--- | :--- |
| **UI** | `Button` | `src/components/ui/button.tsx` | Accessible luxury button + `buttonVariants` export |
| **UI** | `IconButton` | `src/components/ui/icon-button.tsx` | 44×44px accessible icon action button |
| **UI** | `Container` | `src/components/ui/container.tsx` | Responsive max-width rail (`960`/`1440`/`1600px`) |
| **UI** | `SectionHeading` | `src/components/ui/section-heading.tsx` | Eyebrow + serif heading + supporting copy |
| **UI** | `Badge` | `src/components/ui/badge.tsx` | Subtle editorial badges (`gold`, `burgundy`, `neutral`, semantic) |
| **UI** | `PriceDisplay` | `src/components/ui/price-display.tsx` | Integer `paise` → `₹` (`en-IN`) + discount calculation |
| **UI** | `Breadcrumbs` | `src/components/ui/breadcrumbs.tsx` | Semantic `<nav aria-label="Breadcrumb">` trail |
| **UI** | `LoadingState` | `src/components/ui/loading-state.tsx` | `role="status"` loading indicator |
| **UI** | `ErrorState` | `src/components/ui/error-state.tsx` | `role="alert"` recovery state with optional retry |
| **Layout** | `AnnouncementBar` | `src/components/layout/announcement-bar.tsx` | Configurable announcement strip |
| **Layout** | `Header` | `src/components/layout/header.tsx` | Sticky header, wordmark, utility badges, menu state |
| **Layout** | `Footer` | `src/components/layout/footer.tsx` | Navigation, policy links, placeholder contact info |
| **Nav** | `MegaMenu` | `src/components/navigation/mega-menu.tsx` | Animated desktop shop dropdown (`Escape` dismissible) |
| **Nav** | `MobileMenu` | `src/components/navigation/mobile-menu.tsx` | Slide-in accessible mobile drawer with scroll lock |
| **Catalog** | `CollectionCard` | `src/components/collections/collection-card.tsx` | Category (`3:4`) & Editorial (`4:3`) card variants |
| **Catalog** | `ProductCard` | `src/components/products/product-card.tsx` | Product portrait, 3D badge, wishlist toggle, quick view |
| **Catalog** | `ProductGrid` | `src/components/products/product-grid.tsx` | Responsive 2/3/4 column saree grid |
| **Catalog** | `QuickViewModal` | `src/components/products/quick-view-modal.tsx` | Keyboard-accessible preview modal + bag/wishlist actions |
| **Home** | `HeroSection` | `src/components/home/hero-section.tsx` | Editorial hero with priority LCP image + motion entrance |
| **Home** | `FeaturedCategoriesSection` | `src/components/home/featured-categories-section.tsx` | 6 saree categories |
| **Home** | `FeaturedCollectionsSection` | `src/components/home/featured-collections-section.tsx` | 2 curated editorial collection cards |
| **Home** | `NewArrivalsSection` | `src/components/home/new-arrivals-section.tsx` | Sample product preview grid |
| **Home** | `BrandStorySection` | `src/components/home/brand-story-section.tsx` | Heritage craftsmanship band with GSAP `ScrollParallax` |
| **Home** | `ThreeDTeaserSection` | `src/components/home/three-d-teaser-section.tsx` | Progressive 3D showcase section |
| **Home** | `StoreExperienceSection` | `src/components/home/store-experience-section.tsx` | Physical store placeholder section |
| **Home** | `NewsletterSection` | `src/components/home/newsletter-section.tsx` | Presentational opt-in form (no fake submission) |
| **Animation** | `Reveal` | `src/components/animations/reveal.tsx` | `motion/react` viewport reveal |
| **Animation** | `ScrollParallax` | `src/components/animations/scroll-parallax.tsx` | `gsap` + `@gsap/react` `ScrollTrigger` parallax |
| **3D** | `detectWebGLCapability` | `src/components/3d/webgl-detection.ts` | WebGL 2, software-renderer & Save-Data checks |
| **3D** | `ViewerErrorBoundary` | `src/components/3d/viewer-error-boundary.tsx` | Graceful React ErrorBoundary fallback |
| **3D** | `Progressive3DViewer` | `src/components/3d/progressive-3d-viewer.tsx` | 2D-first opt-in container + capability check + fallback |
| **3D** | `SareeStage` | `src/components/3d/saree-stage.tsx` | Dynamic R3F v9 canvas (`frameloop="demand"`, Lightformers) |

---

## 3. State Management
- **`useUiPreviewStore` (`src/lib/store.ts`, Zustand):** Strictly ephemeral client-side preview state (wishlist IDs, sample bag counter, mobile menu state, quick-view modal ID). Persistent DB-backed carts and wishlists replace preview counters in Phases 3–5.

---

## 4. Network Boundary (`src/proxy.ts`)
Next.js 16 `proxy.ts` sets security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) and prepares the exact hook point for `@supabase/ssr` `getClaims()` session refresh in Phase 3.
