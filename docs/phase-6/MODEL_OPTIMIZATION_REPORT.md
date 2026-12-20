# RANGOLI — Phase 6 Model Optimization Report

## Enforced Budgets (`src/lib/3d/asset-budgets.ts`)

| Metric | Desktop LOD | Mobile LOD | Hard Failure |
| --- | --- | --- | --- |
| File Size | `<= 8.00 MB` | `<= 3.50 MB` | `> 10 MB` desktop / `> 4.5 MB` mobile |
| Triangles | `<= 80,000` | `<= 35,000` | Warning emitted above target |
| Draw Calls (Primitives) | `<= 8` | `<= 5` | Warning emitted above target |
| Texture Resolution | `<= 2048 px` | `<= 1024 px` | Policy enforced during KTX2 step |
| Geometry Compression | Draco (`KHR_draco_mesh_compression`) | Draco | Recommended warning if missing >10k tris |
| Texture Compression | KTX2 (`KHR_texture_basisu`) | KTX2 | Recommended warning if textures uncompressed |
| Fallback Poster | `<= 120 KB` WebP/AVIF | `<= 120 KB` | N/A |

## Validator Coverage (`src/lib/3d/asset-validator.ts` & `scripts/validate-3d-assets.mjs`)
- Rejects truncated files, invalid magic bytes, non-glTF 2.0 versions, malformed JSON chunks, and unsafe external image/buffer URIs.
- Flags missing Draco compression on dense meshes, missing KTX2 on textured assets, and > 1 animation clip.
- Recognizes `KHR_materials_sheen` for silk weave validation.

## Actual Client Asset Status
- **0** client `.glb` saree models exist in `public/models/` yet. Validation tests used in-memory synthetic binary buffers exclusively and never wrote fake models to disk.
