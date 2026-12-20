# 3D Asset Pipeline — RANGOLI

**Phase:** 1 of 8  
**Last Updated:** 2026-12-19  
**Standardized Tools:** Blender `4.5 LTS` (patch support thru Jul 2027) or `5.2 LTS` (thru Jul 2028) + `@gltf-transform/cli@4.5.1`  
**Local Environment Check:** Blender is **not currently installed** on this dev machine (`[CONFIRMED]` — install required before Phase 6 3D production).

---

## 1. End-to-End Blender → GLB Production Pipeline

### Stage 1: Real-World Reference Capture (Genuine Product Source)
- Capture flat-lay macro photos of the **actual saree SKU**: body weave, pallu design, border repeat, blouse piece, and zari sheen under neutral D65 daylight.
- Measure exact real-world dimensions (width ~1.15–1.2 m, visible draped height ~1.65–1.85 m on invisible/minimal display form or sculptural hanger).
- Log SKU + color-reference card (e.g., Macbeth/gray card) to preserve accurate silk hues in linear/sRGB color space.

### Stage 2: Modeling & Draping in Blender LTS
- Use a standardized **base drape rig / mannequin-free sculptural form** (so saree collections feel cohesive visually and artists reuse pleat topology).
- **Scale & Transform:** Real-world meters (`1 unit = 1 m`), Y-up exported via glTF convention, origin centered at base (`Z=0` in Blender). Apply All Transforms (`Ctrl+A`).
- **Topology & Cleanliness:**
  - Clean quad-dominant topology during cloth sim, triangulated cleanly on export.
  - Separate logical sub-meshes/material slots where helpful: `body_fabric`, `border_zari`, `pallu_panel`, `tassels_kuchus` (optional).
  - Double-sided caution: prefer slightly modeled thickness on visible pallu edge hem rather than relying solely on backface rendering where shadows look flat.
- **Cloth Motion (Optional Hero Loop):**
  - Bake Blender cloth physics simulation (subtle 4–6 s seamless breeze sway — minimal displacement to avoid clipping).
  - Convert baked cache to **lightweight armature bones** or **compressed shape keys** (Blender physics caches do NOT export directly to glTF).

### Stage 3: PBR Materials & Texture Baking
- Author PBR maps strictly compliant with glTF 2.0 core + approved extensions:
  - `baseColor` (sRGB)
  - `normal` (linear, OpenGL +Y convention)
  - `metallicRoughness` (packed: G=roughness, B=metalness, linear)
  - Optional `sheen` (`KHR_materials_sheen` for authentic silk grazing luster)
  - Optional `occlusion` (baked subtle self-fold AO packed into R channel of ORM texture)
- Avoid Blender-only procedural shaders in final export — **bake** procedural weave/zari patterns to seamless image textures.
- **No Unlicensed Assets:** All textures/HDRIs/models must be created from RANGOLI's genuine sarees or properly licensed CC0/commercial sources with recorded provenance.

### Stage 4: Export Raw `.glb` from Blender
- **Format:** `glTF Binary (.glb)`
- **Include:** Selected Objects, UV maps, Normals, Materials, Shape Keys / Animations (sampled cleanly if animated).
- **Geometry:** Export uncompressed or lightly Draco-encoded; prefer running **`gltf-transform`** in Stage 5 so Draco + KTX2 + dedupe + prune run deterministically in CI/CLI.

### Stage 5: Post-Processing Optimization (`@gltf-transform/cli@4.5.1`)
Recommended repeatable CLI optimization command template (verify exact flags on Phase 6 sample GLB):

```bash
# Desktop LOD (higher texture detail for 4K zoom on pallu/zari)
gltf-transform optimize input_raw.glb output_desktop.glb \
  --compress draco \
  --texture-compress ktx2 \
  --texture-size 2048

# Mobile LOD (lean VRAM & download for Indian 4G networks)
gltf-transform optimize input_raw.glb output_mobile.glb \
  --compress draco \
  --texture-compress ktx2 \
  --texture-size 1024
```
*(Exact KTX2 mode choice — `uastc` for high-detail zari normal/baseColor vs. `etc1s` for smaller auxiliary maps — should be tuned visually on the first sample silk saree so zari sparkle does not show block compression artifacts!)*

### Stage 6: 2D Fallback Poster Rendering
- Render a clean matched-camera **`4:5` Cycles/EEVEE poster** (same framing/lighting as default 3D camera!) exported as AVIF/WebP (`≤ 120 KB`) so transitioning from `poster_3d_url` → live 3D Canvas feels seamless with zero visual jump.

---

## 2. Strict Asset Budgets (QA Gate)

| Metric | Desktop LOD (`glb_url`) | Mobile LOD (`glb_mobile_url`) | Hard Failure Threshold |
| :--- | :--- | :--- | :--- |
| **Final `.glb` File Size** | ≤ 8 MB (target 3–6 MB) | ≤ 3.5 MB (target 1.2–2.5 MB) | > 10 MB desktop / > 4.5 MB mobile |
| **Triangle Count** | ≤ 80,000 tris (target 35–60k) | ≤ 35,000 tris (target 15–25k) | > 120k tris |
| **Draw Calls** | ≤ 8 | ≤ 5 | > 12 |
| **Texture Resolution** | Max `2048 × 2048` (UASTC KTX2) | Max `1024 × 1024` (KTX2) | Any `4096 × 4096` texture |
| **Texture Format** | KTX2 (`KHR_texture_basisu`) | KTX2 (`KHR_texture_basisu`) | Uncompressed 16-bit PNG/TIFF |
| **Geometry Compression** | Draco (`KHR_draco_mesh_compression`) | Draco | Uncompressed raw mesh |
| **Animation Clips** | ≤ 1 looping sway clip (`≤ 6 s`) | Optional / Vertex shader | Multi-clip bloated morph caches |

---

## 3. Naming Convention & Storage Layout

Use immutable, cache-busted versioned paths in Supabase bucket `catalog-3d`:
```text
catalog-3d/
  products/{product_id}/v{n}/
    {sku}-desktop.glb
    {sku}-mobile.glb
    {sku}-poster.webp
    manifest.json        # Optional metadata: tri count, file bytes, camera presets, artist QA sign-off
```
Never overwrite an existing `v1/` asset path in-place — upload `v2/` so CDN `max-age=31536000, immutable` caching never serves stale geometry/textures.

---

## 4. Pre-Publish 3D QA Checklist (Mandatory Before `has_3d = true`)

- [ ] **Genuine SKU Match:** Visual color, border width, motif, and pallu match actual product photographs side-by-side.
- [ ] **No Z-Fighting / Flipped Normals:** Inspected from all 360° orbit angles and bottom/top clamps.
- [ ] **Color Fidelity:** Verified under both Daylight and Festive Evening lighting presets (no washed-out maroon or neon gold!).
- [ ] **Budget Pass:** File size, triangle count, draw calls, and texture resolutions pass automated CI/Admin check.
- [ ] **Poster Match:** `poster_3d_url` matches initial camera framing & renders cleanly before JS loads.
- [ ] **Draco + KTX2 Verified:** Loads cleanly in Chrome (desktop + Android), Safari (macOS + iOS — test ASTC transcoding!), and Firefox.
- [ ] **Graceful Fallback Tested:** Disabling WebGL in browser displays full 2D gallery with zero broken images or console crashes.
- [ ] **License & Provenance Recorded:** Confirmed no unauthorized third-party textures or models bundled.
