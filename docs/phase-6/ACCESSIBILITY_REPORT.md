# RANGOLI — Phase 6 Accessibility Report

## Implemented Controls & Assistive Support
- **2D-First Guarantee:** Full saree browsing, zooming, variant switching, and purchasing work identically with WebGL disabled.
- **Keyboard Shortcuts (Active 3D Stage):**
  - `ArrowLeft` / `ArrowRight` — cycle viewpoints (`Front` → `Side` → `Back` → `Detail`)
  - `+` / `=` and `-` — zoom in / zoom out
  - `R` — reset camera to default front view
  - `Escape` — return to 2D view
- **ARIA & Screen-Reader Semantics:**
  - Region `aria-label="Interactive 3D saree viewer"` with visible `focus-visible` ring.
  - Camera preset buttons inside `role="group" aria-label="Camera angles"` using `aria-pressed`.
  - Descriptive `aria-label` on `Zoom in`, `Zoom out`, `Reset camera`, `Auto-rotate saree` / `Pause rotation`, and lighting switch button.
  - Loading progress announced via `role="status" aria-live="polite"`.
- **Reduced Motion (`prefers-reduced-motion: reduce`):**
  - Uses existing `useReducedMotionPreference()` hook (`useSyncExternalStore`).
  - Disables damping interpolation delay (instant snaps), defaults auto-rotate to `false`, and disables the auto-rotate toggle button with an explanatory tooltip.
- **Responsive Touch Support:** Full single-finger orbit drag & pinch-to-zoom enabled via `OrbitControls`; concrete `h-[280px]` height on mobile prevents collapsed canvas controls.
- **Color Contrast:** Burgundy (`#4B1023`), Deep Burgundy (`#260A16`), Champagne Gold (`#C8A46A` on dark surfaces only), and Warm Ivory (`#F8F3EB`) preserve AA contrast across viewer badges and toolbar buttons.
