# RANGOLI — Phase 7 Accessibility & Responsive QA Report

## Responsive Width Matrix (Automated Zero-Overflow Verified)

| Route | `360px` | `390px` | `430px` | `768px` | `1024px` | `1280px` | `1440px` | `1920px` |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/` (Homepage) | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| `/collections/heirloom-edit` | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| `/wishlist` | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| `/shop` | PASS | PASS | — | PASS | PASS | — | PASS | PASS |
| `/product/[slug]` | PASS | PASS | — | PASS | PASS | — | PASS | PASS |
| `/cart` | PASS | PASS | — | PASS | PASS | — | PASS | PASS |
| `/checkout` | PASS | PASS | — | PASS | PASS | — | PASS | PASS |

*(All checked widths satisfied `scrollWidth - clientWidth <= 1px`.)*

## Accessibility Highlights Verified
- Skip link (`#main-content`) present in root layout (`lang="en-IN"`).
- `MotionConfig reducedMotion="user"` globally + `useReducedMotionPreference()` disabling auto-rotate & damping inside 3D viewer.
- Keyboard dismissal (`Escape`) verified on Mobile Menu, Desktop MegaMenu, Search Overlay, Quick View Modal, Product Lightbox, Cart Drawer, and 3D Viewer.
- Accessible names & `aria-pressed` states on wishlist, filter, variant, and 3D camera buttons.
- Form error validation messages rendered visibly inline on `/checkout` (`noValidate` + accessible labels).
- Brand contrast preserved (`#4B1023`, `#260A16`, `#7A5B2A` gold-ink on ivory `#F8F3EB`, `#C8A46A` decor on dark).
- Live screen-reader testing (NVDA/VoiceOver) recommended on staging before Phase 8 public launch.
