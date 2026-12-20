# Design System — RANGOLI (Phase 2)

**Last Updated:** 2026-12-19  
**Token Sources:** `src/styles/tokens.css`, `src/app/globals.css` (`@theme inline`)

---

## 1. Visual Direction
Contemporary Indian luxury fashion house aesthetic — calm, editorial, tactile, and restrained. Generous negative space, sharp architectural hairline borders (avoiding generic rounded SaaS cards and glassmorphism clutter), and refined serif/sans typographic hierarchy.

---

## 2. Color Palette & Accessibility Tokens

| Token (`@theme`) | CSS Custom Property | Hex | Role & Contrast Discipline |
| :--- | :--- | :--- | :--- |
| `burgundy` | `--brand-burgundy` | `#4B1023` | Primary brand accent, primary CTAs, wordmark |
| `burgundy-deep` | `--brand-burgundy-deep` | `#260A16` | Dark hero base, announcement bar, 3D teaser, footer |
| `burgundy-hover` | `--brand-burgundy-hover` | `#3A0B1B` | Hover state for primary actions |
| `gold` | `--brand-gold` | `#C8A46A` | Champagne gold accents, hairlines, badges on dark surfaces |
| `gold-soft` | `--brand-gold-soft` | `#DFD0B6` | Hover tint for gold CTAs |
| `gold-ink` | `--brand-gold-ink` | `#7A5B2A` | Accessible dark-gold text on ivory/white (`>= 4.5:1` contrast target) |
| `ivory` | `--brand-ivory` | `#F8F3EB` | Primary warm raw-silk canvas |
| `beige` | `--brand-beige` | `#EAE0D3` | Subtle section bands, image loading backdrops |
| `charcoal` | `--brand-charcoal` | `#191716` | Primary text (> 15:1 contrast on ivory) |
| `umber` | `--brand-umber` | `#544D47` | Secondary text, captions, metadata |
| `white` | `--brand-white` | `#FFFFFF` | Elevated cards, modal surfaces |
| `border-warm` / `border-subtle` | `--brand-border` | `#D9CEBF` / `#E5DCCF` | Clean editorial hairline dividers |

---

## 3. Typography (`next/font/google`)
- **Editorial Serif Headings:** `Cormorant Garamond` (`400`, `500`, `600`) mapped to `--font-serif`.
- **UI, Body & Numerals:** `Plus Jakarta Sans` (`400`, `500`, `600`) mapped to `--font-sans`.
- **INR Currency Numerals:** `.tabular-price` enforces `font-variant-numeric: tabular-nums lining-nums`.
- **Fluid Display Scale:** Hero `clamp(2.5rem, 5.4vw, 4.6rem)` / Page H1 `clamp(2.25rem, 4.5vw, 3.75rem)` / Section H2 `clamp(1.75rem, 3vw, 2.75rem)`.

---

## 4. Motion & Reduced-Motion Discipline
- **`motion` (`motion/react`):** Wrapped globally in `<MotionConfig reducedMotion="user">`. Used for hero entrance, reveals, mega-menu, mobile drawer, and quick-view modal.
- **`gsap` + `@gsap/react`:** Used for `ScrollParallax` (`ScrollTrigger`), gated via `gsap.matchMedia('(prefers-reduced-motion: no-preference)')`.
- **CSS Fallback:** Global `@media (prefers-reduced-motion: reduce)` disables smooth scroll and shortens transitions/animations.
- **Easing:** Custom silk curve `cubic-bezier(0.22, 1, 0.36, 1)`.

---

## 5. Core Reusable Primitives (`src/components/ui/`)
`Button` (6 variants via CVA), `IconButton` (`44×44px` touch target), `Container` (`default`/`narrow`/`wide`), `SectionHeading`, `Badge` (7 semantic variants), `PriceDisplay` (INR `en-IN` paise formatting), `Breadcrumbs`, `LoadingState`, `ErrorState`.
