# RANGOLI — Phase 4 3D Integration Report

## Integration Strategy

- Reused Phase 2 `Progressive3DViewer` (`src/components/3d/progressive-3d-viewer.tsx`), `ViewerErrorBoundary`, and `detectWebGLCapability()` on `/product/[slug]` strictly for products with `has3D === true` (`sample-01`, `sample-03`).
- **Zero Fake Geometry:** No fabricated saree mesh or fake fabric simulation is rendered. When `product.glbUrl` is `null` (current state awaiting Phase 6 Blender assets), clicking `Check 3D Capability` verifies WebGL 2 availability and explicitly reports `"WebGL 2 Ready · No GLB Loaded Yet"` or falls back smoothly to `"2D Editorial View Active"`.
- **Zero Initial Bundle Cost:** Three.js / R3F / Drei are dynamically imported only when a genuine `glbUrl` is activated. Verified via Playwright network monitor on `/shop`: **0** requests matching `three`, `react-three`, or `drei`.

## Mobile Polish Fix Applied in Phase 4

- Replaced `min-h-[260px] sm:aspect-[4/3]` with explicit `h-[280px] w-full sm:h-auto sm:aspect-[4/3]` on `Progressive3DViewer` after Playwright mobile E2E caught `h-full` collapsing when parent height was `auto`. Re-verified across desktop and mobile (`390px`).

## Pending Phase 6 Dependencies

- Client-selected hero/signature SKUs (`Q-06`).
- Blender LTS installation and genuine `.glb` Draco + KTX2 assets matching Phase 1 budgets.
