# RANGOLI — Phase 6 Product Integration Report

## Integration Contract (`src/lib/3d/asset-registry.ts`)
`resolveProduct3DAsset(product)` enforces strict optional 3D mapping:
- **`has3D === false`:** Returns `null`. PDP renders **only** the fast 2D multi-angle gallery with zero 3D UI or Three.js code.
- **`has3D === true` with invalid/empty `glbUrl`:** Returns `{ status: 'pending_client_glb', desktopUrl: null, mobileUrl: null, supportsClothPhysics: false }`. PDP displays the progressive capability check card and full 2D gallery cleanly.
- **`has3D === true` with valid HTTPS or `/models/*.glb` URL:** Returns `{ status: 'ready', desktopUrl, mobileUrl }` selecting the mobile LOD automatically on viewports `< 768px`.

## URL Security Guard (`isValidModelUrl`)
- Accepts only local `/models/*.glb|gltf` paths or `https://` URLs ending in `.glb`/`.gltf`.
- Rejects `javascript:`, `http://`, and arbitrary non-model URIs.

## Error Isolation
- An invalid, 404, or corrupted `.glb` triggers `ViewerErrorBoundary` → smooth 2D editorial fallback notice. It **never** breaks variant selection, wishlist controls, or `Add to Shopping Bag`.
