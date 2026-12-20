# Design Direction — RANGOLI

**Phase:** 1 of 8  
**Last Updated:** 2026-12-19  
**Classification:** `[RECOMMENDATION]` — Aesthetic direction pending client brand guide & logo sign-off (`Q-01`).

---

## 1. Brand Personality & Visual Positioning

RANGOLI should evoke a **quietly opulent contemporary Indian textile atelier** — bridging ancestral handloom craft with modern gallery minimalism. The sarees themselves carry intricate jewel tones, zari gold, and woven geometry; therefore, **the UI frame must stay calm, airy, and editorial** so photography and 3D silk sheen take center stage.

**Design Pillars:**
- **Editorial Calm over Clutter:** Generous whitespace, restrained borders, zero noisy "flash sale" popups or discount countdown gimmicks.
- **Tactile Authenticity:** Paper-like warm neutral surfaces, subtle hairline dividers, crisp macro fabric presentation.
- **Confident Restraint:** Luxury Indian typography pairing, balanced gold accents used sparingly (never gaudy neon gradients).
- **Accessible Opulence:** Every color pair verified for WCAG 2.1 AA contrast (`≥ 4.5:1` for body copy).

---

## 2. Recommended Color System (Tailwind v4 `@theme` Tokens)

> Pending client confirmation against existing physical-store signage/packaging (`Q-01`).

| Role | Proposed Token | Hex (Preview) | Usage |
| :--- | :--- | :--- | :--- |
| Primary Canvas | `--color-ivory` | `#FAF7F2` | Main storefront background (warm raw-silk paper feel) |
| Elevated Surface | `--color-alabaster` | `#FFFFFF` | Cards, drawers, modals, checkout summary |
| Muted Surface | `--color-sand` | `#EFE9DF` | Subtle section bands, skeleton loaders, footer base |
| Primary Text | `--color-charcoal` | `#1C1917` | Body text, headings, nav links (> 15:1 contrast on ivory) |
| Secondary Text | `--color-umber` | `#57504A` | Captions, metadata, helper copy (> 6.5:1 contrast on ivory) |
| Primary Heritage Accent | `--color-sindoor` | `#6E1F2A` | Deep heirloom maroon/burgundy for primary CTAs & active states |
| Metallic Accent (Decor Only) | `--color-zari` | `#B08A42` | Hairlines, 3D badges, active underlines (avoid for small body text!) |
| Dark Contrast Accent | `--color-zari-ink` | `#7A5C22` | Accessible gold-brown tone when text accent is needed |
| Hairline Border | `--color-border-warm` | `#DFD6C9` | Clean editorial dividers & inputs |
| Semantic Success | `--color-forest` | `#1F513F` | In Stock, Verified Payment, Confirmation |
| Semantic Warning | `--color-turmeric` | `#8F5A0E` | Low Stock / Last Piece alert |
| Semantic Error | `--color-crimson` | `#9F1D20` | Form errors, Payment Failed, Out of Stock |

---

## 3. Typography System (`next/font/google`)

- **Display / Editorial Headings:** **Cormorant Garamond** (or **Playfair Display**) — high-contrast refined serif for hero titles, collection names, and heritage story headings.
- **UI / Body / Commerce / Numerals:** **Plus Jakarta Sans** (or **Inter**) — clean geometric readability for filters, specs, checkout forms, and Admin tables.
- **INR Numeric Discipline:** Apply `font-variant-numeric: tabular-nums lining-nums;` on all prices (`₹1,24,500`), cart totals, stock counts, and GST breakdowns so columns align effortlessly.
- **Type Scale (`rem` fluid via `clamp()`):**
  - Hero Display: `clamp(2.5rem, 5vw, 4.75rem)` / leading `1.05`
  - Page H1: `clamp(2rem, 3.5vw, 3rem)` / leading `1.12`
  - Section H2: `clamp(1.5rem, 2.5vw, 2.25rem)` / leading `1.2`
  - Product Title: `1rem–1.125rem` (medium)
  - Body Copy: `0.9375rem–1rem` (leading `1.6`)
  - Metadata / Labels: `0.75rem–0.8125rem` (wide tracking `0.06em–0.12em` for uppercase editorial labels)

---

## 4. Photography & Saree Aspect Ratios

- **Product Cards & PDP Main Portrait:** **`3:4` or `4:5` vertical portrait** — sarees are tall draped garments; square `1:1` crops cut off pallu or pleats!
- **Editorial Hero:** Desktop `16:9` / `21:10` with safe focal point; Mobile dedicated `4:5` portrait crop (`<picture>` / responsive art direction).
- **Mandatory Shot Types (Recommended per SKU):**
  1. `full_drape` (primary card image)
  2. `pallu` (hover swap image on card + key PDP frame)
  3. `border` (macro zari/craftsmanship detail)
  4. `blouse` (unstitched blouse fabric swatch/context)
  5. `macro` (close-up weave texture verifying fabric authenticity)
- **Strict Rule:** Zero unassociated stock photography or AI-invented swatch mismatches on real SKU listings (`[CONFIRMED]`).

---

## 5. Motion & Interaction Direction

| Tool | Use Strictly For | Examples |
| :--- | :--- | :--- |
| **`motion` (`motion/react`)** | React state/layout micro-interactions | Cart drawer slide, filter panel, tab underlines, wishlist heart pop, variant swatch spring, modal fade |
| **`gsap` + `@gsap/react`** | Scroll choreography & hero timelines | Subtle hero headline stagger, editorial story reveals, `ScrollTrigger` parallax bands |
| **R3F / Three.js** | 3D cloth/camera transitions | Smooth damped camera preset transitions (Full Drape → Pallu → Border), gentle breeze sway toggle |

- **Motion Tone:** Silk-like, slow, poised easing (`[0.22, 1, 0.36, 1]` / `power3.out`, durations `0.35s–0.8s`). Never bouncy or frantic.
- **Accessibility:** Global `<MotionConfig reducedMotion="user">` + GSAP `matchMedia("(prefers-reduced-motion: reduce)")` disables parallax and auto-rotation.

---

## 6. Key Component Patterns
- **3D Experience Badge:** Subtle bordered pill (`3D View` with minimal cube icon) resting unobtrusively on card corner; never covers pallu or zari details.
- **One-of-a-Kind Indicator:** Refined `"Only 1 Piece Available"` / `"Last Heirloom Piece"` note (calm turmeric/umber tone, not aggressive flashing red).
- **Admin Console Aesthetic:** Neutral light slate/white high-density workspace built with `shadcn/ui` tables — prioritizing clarity, speed, keyboard shortcuts, and error prevention over editorial flourish.
