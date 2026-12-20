# RANGOLI — Phase 6 Viewer Architecture

## Component Stack
- **`Progressive3DViewer`** (`src/components/3d/progressive-3d-viewer.tsx`): Lightweight 2D-first shell rendered on 3D-enabled PDPs. Loads **zero** Three.js bytes until activated by user click AND WebGL 2 hardware capability passes.
- **`LazySareeStage`** (`next/dynamic(..., { ssr: false })` → `src/components/3d/saree-stage.tsx`): Isolated R3F v9 + Drei v10 canvas chunk (`3tqd6gaz7szhi.js`, lazy-only).
- **`ViewerErrorBoundary`** (`src/components/3d/viewer-error-boundary.tsx`): Catches runtime shader, network, or malformed GLB errors and falls back seamlessly to the 2D poster.
- **`detectWebGLCapability()`** (`src/components/3d/webgl-detection.ts`): Filters missing WebGL 2 and software renderers (`SwiftShader`, `llvmpipe`, `Microsoft Basic Render`).

## Interactive Capabilities (When Valid GLB Present)
- **360° Drag & Touch Orbit:** `OrbitControls` with `enablePan={false}`, smooth damping, `minDistance={1.0}`, `maxDistance={4.5}`.
- **Camera Viewpoints (`CAMERA_PRESETS`):** `Front`, `Side`, `Back`, `Detail` with damped interpolation calling `invalidate()` only while moving.
- **Zoom & Reset:** Discrete `Zoom In` / `Zoom Out` / `Reset Camera` buttons + keyboard shortcuts (`+`, `-`, `R`).
- **Lighting Presets (`LIGHTING_PRESETS`):**
  - `Ivory Studio` (`#F4EFE7`, soft neutral key + warm champagne zari rim)
  - `Festive Evening` (`#260A16`, higher warm-gold zari glint)
- **Auto-Rotate Toggle:** Strictly defaults to **`false`**; automatically disabled when `prefers-reduced-motion: reduce` is active.
- **Loading Progress:** Real percentage progress bar bridged via Drei `useProgress()`.
- **No Claimed Cloth Physics:** Viewer explicitly reports `supportsClothPhysics: false`.

## Resource Lifecycle & Disposal
- Clones loaded scene (`scene.clone(true)`), disposes cloned geometries, materials, and texture maps on unmount via `disposeObjectResources()`, and clears `useGLTF.clear(modelUrl)`.
- Attaches `webglcontextlost` listener calling `event.preventDefault()` and switching smoothly to 2D fallback.
