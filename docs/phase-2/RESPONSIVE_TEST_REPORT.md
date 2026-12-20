# Responsive Test Report — RANGOLI (Phase 2)

**Last Updated:** 2026-12-19  
**Tool:** Playwright (`chromium-desktop` + `chromium-mobile` Pixel 7 profile)  
**Test File:** `tests/e2e/storefront.spec.ts`

---

## 1. Overflow & Viewport Matrix (All 8 Required Widths)

Threshold asserted: `document.documentElement.scrollWidth - document.documentElement.clientWidth <= 1`

| Viewport Width | Result (Desktop Project) | Result (Mobile Project) | Notes |
| :---: | :---: | :---: | :--- |
| `360 px` | ✅ Pass | ✅ Pass | 2-column category & product grids, zero horizontal overflow |
| `390 px` | ✅ Pass | ✅ Pass | Mobile menu drawer, header wordmark centered (`flex-1` symmetry) |
| `430 px` | ✅ Pass | ✅ Pass | Balanced hero & newsletter spacing |
| `768 px` | ✅ Pass | ✅ Pass | 3-column category grid, 2-column editorial collections |
| `1024 px` | ✅ Pass | ✅ Pass | Desktop horizontal nav + mega-menu active |
| `1280 px` | ✅ Pass | ✅ Pass | 6-column category strip, 4-column New Arrivals grid |
| `1440 px` | ✅ Pass | ✅ Pass | Target editorial max-width rail (`max-w-[1440px]`) |
| `1920 px` | ✅ Pass | ✅ Pass | Centered rail; full-bleed hero/footer bands |

---

## 2. Visual Inspection Notes (Screenshots Reviewed)
- **`desktop-1440-hero.png` & `desktop-1440-full.png`:** Strong editorial hierarchy, warm ivory/burgundy/champagne-gold palette, crisp left-column hero legibility over sunlit sandstone courtyard, clean 6-card category row, cohesive 2-card editorial collections, clean 4-card New Arrivals grid with unobtrusive `3D Ready` / `Sample` badges, dark burgundy 3D teaser band, architectural boutique band, and balanced footer.
- **`mobile-390-hero.png` (Issue Caught & Fixed):**
  - Initial mobile capture revealed the gold eyebrow (`RANGOLI · INDIAN SAREE HOUSE`) sat over the brightest part of the sandstone arch, slightly reducing contrast, and the wordmark was slightly left of mathematical center on mobile.
  - **Fix applied:** Strengthened mobile directional gradient (`from-burgundy-deep/92 via-burgundy-deep/72 to-burgundy-deep/40`) in `hero-section.tsx` and balanced `flex-1` left/right header wrappers in `header.tsx`. Rebuilt & re-verified via Playwright.

---

## 3. Manual / Real-Device QA Pending (Phase 7)
- Physical Android Chrome (mid-range 4G device) and iOS Safari 16+ touch/safe-area testing.
- Real WebGL 2 3D saree model pinch/orbit scroll-trap testing once Phase 6 GLB assets exist.
