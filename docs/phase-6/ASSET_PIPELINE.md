# RANGOLI — Phase 6 3D Asset Pipeline Guide (Designer Handoff)

## 1. Local Environment Status
- **Blender:** Not installed on this machine (`where.exe blender` exit `1`). Do not silently install; artists should author on workstations running **Blender 4.5 LTS / 5.2 LTS**.
- **GLB Validation CLI:** Built and ready locally via **`npm run assets:validate`** (`scripts/validate-3d-assets.mjs`).

## 2. Repeatable Workflow for Future Designers

1. **Capture Real Saree References:** Flat-lay macro photos of actual body weave, border repeat, pallu, blouse, and zari sheen under neutral D65 daylight + color card.
2. **Model & Drape in Blender LTS:**
   - Real-world scale (`1 unit = 1 m`), Y-up glTF export, origin centered at base, apply transforms (`Ctrl+A`).
   - Clean quad-dominant topology; separate material slots (`body_fabric`, `border_zari`, `pallu_panel`).
   - Optional subtle breeze loop baked to skeletal rig or compressed shape keys (≤ 6 s).
3. **Author PBR Materials:**
   - `baseColor` (sRGB), `normal` (linear, OpenGL +Y), packed `metallicRoughness` (G=roughness, B=metalness).
   - Silk grazing luster via **`KHR_materials_sheen`**.
   - Zari metallic borders (`metalness: 0.85–1.0`, `roughness: 0.25–0.42`).
   - Avoid procedural-only Blender shaders — bake all weaves to image textures.
4. **Export Raw Self-Contained `.glb`:** Zero external image/buffer URIs.
5. **Optimize with `@gltf-transform/cli`:**
   ```bash
   # Desktop LOD (target <= 8 MB, 2048px textures)
   gltf-transform optimize raw.glb {SKU}-desktop.glb \
     --compress draco --texture-compress ktx2 --texture-size 2048

   # Mobile LOD (target <= 3.5 MB, 1024px textures)
   gltf-transform optimize raw.glb {SKU}-mobile.glb \
     --compress draco --texture-compress ktx2 --texture-size 1024
   ```
6. **Render Matched 2D Fallback Poster:** Export WebP/AVIF (`<= 120 KB`) matching the default `front` camera framing.
7. **Validate Before Upload:**
   ```bash
   npm run assets:validate path/to/exported-models
   ```
8. **Immutable Versioned Storage Path:**
   ```text
   catalog-3d/products/{product_id}/v{n}/{SKU}-desktop.glb
   catalog-3d/products/{product_id}/v{n}/{SKU}-mobile.glb
   catalog-3d/products/{product_id}/v{n}/{SKU}-poster.webp
   catalog-3d/products/{product_id}/v{n}/manifest.json
   ```
   Generated deterministically via `build3DAssetStoragePath()` in `src/lib/3d/asset-budgets.ts`.
