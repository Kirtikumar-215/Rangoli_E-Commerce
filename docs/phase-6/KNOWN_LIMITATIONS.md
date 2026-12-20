# RANGOLI — Phase 6 Known Limitations & Pending Inputs

## 1. Blender & Genuine Client `.glb` Models
- **Blender is not installed** on this workstation (`where.exe blender` exit `1`); no software installation was performed silently.
- **`public/models/` is empty:** Zero genuine client `.glb` saree assets exist yet. No fake saree geometry or primitive boxes are misrepresented as real sarees.
- **No Physical Cloth Simulation:** Real-time cloth physics is explicitly NOT implemented or claimed (`supportsClothPhysics: false`). Future hero loops should follow `ASSET_PIPELINE.md` (pre-baked Blender skeletal/shape-key loop ≤ 6 s).

## 2. Self-Hosted Draco / Basis Decoders
- `next.config.ts` already configures immutable `application/wasm` headers for `/models/:path*.wasm` and `/decoders/:path*.wasm`.
- Actual `draco_decoder.wasm` and `basis_transcoder.wasm` binaries matching `three@0.187.0` should be copied into `public/decoders/` once the first Draco/KTX2-compressed client `.glb` is delivered for staging verification.

## 3. Earlier Phase Blockers Still Open (`Q-01`–`Q-17`)
- Remote Supabase staging/production credentials (`ap-south-1`, `Q-15`) and Razorpay Test Mode (`rzp_test_*`) keys remain pending.
- Genuine product photography, SKUs, INR prices, GSTIN/HSN verification, shipping/COD/return policies, and flagship store details remain unfabricated placeholders.

## 4. Issue Logged & Fixed During Phase 6
- Renamed `tests/unit/phase6-3d-pipeline.test.ts` → `.tsx` because it contained JSX fixtures for `ViewerErrorBoundary` and `Progressive3DViewer`. Re-ran full `lint`, `typecheck`, `test`, `build`, and `test:e2e` cleanly.
