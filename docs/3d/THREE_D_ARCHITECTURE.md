# 3D Architecture — RANGOLI

**Phase:** 1 of 8  
**Last Updated:** 2026-12-19 (Revised in Phase 1.1 Technical Verification)  
**Stack (Verified):** `three@0.187.0`, `@react-three/fiber@9.8.2`, `@react-three/drei@10.7.9`, React `19.3.1`, Next.js `16.5.3`

---

## 1. Architectural Role of 3D in RANGOLI

3D is a **high-trust luxury differentiator**, **not** a gimmick or a blocker to shopping (`[CONFIRMED]`). Shoppers use it to inspect:
- Full silhouette & drape fall (how pleats and pallu sit).
- Silk sheen, organza/chiffon translucency, and metallic zari reflection under daylight vs. festive evening lighting.
- Close-up border and pallu motifs.

**Core Engineering Rule:** Every 3D-enabled saree **also** carries genuine multi-angle 2D photographs and a crisp 2D fallback poster. Removing WebGL must still leave a 10/10 purchase experience.

---

## 2. Progressive Enhancement & Lazy-Loading Architecture

```mermaid
flowchart TD
  subgraph Authoring["1. 3D Authoring (Offline Workstation)"]
    Photo["Genuine Saree Reference Photos & Fabric Swatches"]
    Blender["Blender 4.5 / 5.2 LTS (Mesh, Drape Sim, UV, PBR Zari/Silk)"]
    Bake["Bake Cloth Motion (Skeletal / Shape Keys) & PBR Maps"]
    RawGLB["Export Raw .glb (Textures Embedded)"]
  end

  subgraph Optimize["2. Optimization & QA Pipeline"]
    GLTF["gltf-transform CLI"]
    Draco["KHR_draco_mesh_compression (Geometry)"]
    KTX2["KHR_texture_basisu / KTX2 (UASTC / ETC1S)"]
    LOD["Two LOD Tiers: Desktop <= 8 MB | Mobile <= 3.5 MB"]
    Poster["High-Res 2D Fallback Poster (WebP/AVIF)"]
    QA["QA Gate: Triangle Budget, Normals, Color Accuracy, License Check"]
  end

  subgraph Storage["3. Delivery & Admin Binding"]
    Bucket["Supabase Storage (Versioned Immutable Keys)"]
    Admin["Admin 3D Asset Binder (SKU/Variant Mapping + has_3d Flag)"]
  end

  subgraph Runtime["4. Browser Runtime (Progressive Enhancement)"]
    Detect{"WebGL 2 & Device Capability Check"}
    Fast2D["Instant 2D Poster + Genuine Multi-Angle Gallery"]
    LazyR3F["Lazy Dynamic Import: R3F v9 + Drei v10 + Three.js"]
    Decoders["Self-Hosted Draco & Basis WASM Decoders"]
    Scene["Interactive Scene (Orbit, Camera Presets, Light Mood, Reduced Motion)"]
    Fallback["Context-Lost / ErrorBoundary -> Seamless 2D Gallery"]
  end

  Photo --> Blender --> Bake --> RawGLB --> GLTF
  GLTF --> Draco --> LOD
  GLTF --> KTX2 --> LOD
  Blender --> Poster
  LOD --> QA
  Poster --> QA
  QA --> Bucket
  Bucket --> Admin
  Bucket --> Fast2D
  Fast2D --> Detect
  Detect -->|"Capable + Desktop Click/Intersection OR Mobile Click-to-Load"| LazyR3F
  Detect -->|"No WebGL / Low Memory / Save-Data"| Fast2D
  LazyR3F --> Decoders --> Scene
  Scene -->|"WebGL Error / Lost Context"| Fallback
```

*(Standalone source: [../architecture/diagrams/three-d-pipeline.mmd](../architecture/diagrams/three-d-pipeline.mmd))*

### Next.js 16 Isolation Rules
1. All Three.js / R3F / Drei code lives strictly under `src/features/three-d/` inside `'use client'` modules.
2. Loaded via `next/dynamic(() => import('@/features/three-d/SareeViewer'), { ssr: false, loading: () => <ViewerPoster /> })`.
3. Add `transpilePackages: ['three', '@react-three/fiber', '@react-three/drei']` in `next.config.ts`.
4. **Zero R3F imports** in layout, header, cart, checkout, or non-3D catalogue routes — keeps initial JS bundle well below `220 KB` gzipped.

---

## 3. React Three Fiber Scene Graph Design

```text
<ViewerErrorBoundary fallback={<Gallery2D />}>
  <Canvas
    dpr={isMobile ? [1, 1.5] : [1, 2]}
    frameloop={isAnimating ? 'always' : 'demand'}   // Saves battery & GPU when idle!
    gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping }}
    camera={{ position: [0, 1.15, 2.8], fov: 35, near: 0.1, far: 30 }}
    onCreated={attachContextLossHandler}
  >
    <color attach="background" args={['#F4EFE7']} />
    <LightingRig preset={lightingMode} />           // 'daylight' | 'evening' (PMREM lightweight HDRI or procedural Lightformers!)
    <Suspense fallback={<LoadingProgressOverlay />}>
      <SareeModel
        url={isMobile ? glbMobileUrl : glbDesktopUrl}
        clipEnabled={motionEnabled && !prefersReducedMotion}
        variantMaterialOverrides={...}
      />
      <ContactShadows opacity={0.35} blur={2.4} frames={1} /> // Baked once (frames=1) for perf!
    </Suspense>
    <CameraRig preset={activePreset} />              // Smooth damped transitions to Full / Pallu / Border
    <OrbitControls
      enablePan={false}
      minDistance={1.1}
      maxDistance={4.2}
      minPolarAngle={0.35}
      maxPolarAngle={Math.PI * 0.56}
    />
  </Canvas>
</ViewerErrorBoundary>
```

### Performance Optimizations Inside the Scene
- **On-Demand Rendering (`frameloop="demand"`):** When fabric sway animation is paused and the camera isn't moving, GPU renders **zero** frames — massive battery savings on laptops & phones. *Implementation note:* Drei `OrbitControls` calls `invalidate()` automatically on drag/damping; any custom `CameraRig` preset transition **must** call `invalidate()` on each interpolated frame until settled.
- **Procedural Studio Lighting (`<Environment><Lightformer /></Environment>`):** Avoids downloading multi-megabyte `.hdr` files while yielding realistic silk highlights and golden zari reflections.
- **Single-Frame Contact Shadows:** `<ContactShadows frames={1} />` avoids recalculating shadow blur every frame.
- **Disposal Discipline:** Dispose per-model cloned `geometry`, `material`, and GPU textures when unmounting PDP routes to prevent mobile Safari tab crashes (OOM); keep `DRACOLoader` / `KTX2Loader` transcoder instances reused or bounded at module level so navigating between two 3D PDPs does not break in-flight WASM workers.
- **Single Active Canvas Limit:** Never mount multiple live `<Canvas>` instances on a catalogue grid page! Maximum **1 active WebGL context** at any time.

---

## 4. Fabric & Material Rendering Strategy

Sarees have distinct textile behaviors that generic PBR plastic fails to represent:
- **Silk (Kanjeevaram, Banarasi, Tussar):** `MeshPhysicalMaterial` via glTF **`KHR_materials_sheen`** (soft grazing-angle luster) + subtle anisotropy/high-frequency woven normal map + calibrated roughness map (never flat mirror!).
- **Zari (Gold/Silver Metallic Borders & Buttis):** Separate material mask or packed metallic-roughness map (`metalness: 0.85–1.0`, `roughness: 0.25–0.42`, tinted metallic albedo) so gold glints distinctly from silk thread.
- **Sheer / Translucent (Organza, Chiffon, Tissue):** Carefully controlled alpha/transmission (`alphaMode: MASK` or lightweight `BLEND` where sorting stays clean — avoid expensive full-screen `transmission` passes on mobile GPUs!).
- **Cotton / Handloom (Chanderi, Tant, Linen):** Higher roughness (`0.78–0.95`), crisp woven normal map, minimal sheen, softer diffused rim light.

---

## 5. Fabric Animation Strategy

| Tier | Approach | When Used | Cost / Trade-off |
| :--- | :--- | :--- | :--- |
| **Tier 1 (Preferred Launch)** | **Pre-baked Blender cloth loop → Skeletal rig or compressed Morph Targets (Shape Keys)** playing gently at low amplitude via `THREE.AnimationMixer` | Hero/flagship 3D sarees with subtle breeze/pallu sway | Highest visual fidelity, zero runtime physics CPU cost, predictable mobile FPS |
| **Tier 2 (Light Fallback)** | **Lightweight custom vertex-shader breeze wave** weighted by vertex mask (top anchored, lower pallu moves subtly) | Static draped GLBs without baked animation clips | Tiny file size (~0 KB extra animation data), smooth 60 FPS on mobile |
| **Not Recommended for v1** | Real-time CPU cloth physics solver (`ammo.js` / Verlet self-collision) | N/A | Heavy CPU load, jittery collisions on complex pleated sarees, drains mobile battery |

- Respect **`prefers-reduced-motion: reduce`**: default animation toggle to **OFF** on reduced-motion systems.

---

## 6. Device Capability Detection & Fallback Policy

Trigger automatic **2D Gallery Fallback** (no error dialog blocking purchase!) when **any** condition holds:
1. Browser lacks WebGL 2 context creation.
2. Renderer string identifies software fallback (`SwiftShader`, `llvmpipe`, `Microsoft Basic Render Driver`).
3. `navigator.connection?.saveData === true` (user explicitly opted into data saver — show `"Load 3D (est. 2–3 MB)"` manual button instead of auto-load).
4. `navigator.deviceMemory` (where supported) `≤ 2 GB` → click-to-load with warning or 2D default.
5. `webglcontextlost` event fires or React `ErrorBoundary` catches shader/network/decoder failure.
6. GLB fetch fails (404 / timeout > 12s) → fall back cleanly to `poster_3d_url` + gallery images and log telemetry event.

---

## 7. Self-Hosted Decoders & CSP Notes
- Place Draco WASM (`draco_decoder.wasm`, `draco_wasm_wrapper.js`) and Basis/KTX2 transcoder files in `public/decoders/draco/` and `public/decoders/basis/` matched to the installed `three@0.187.0` package version!
- Configure `next.config.ts` `headers()` for `/decoders/:path*.wasm` with `Content-Type: application/wasm` and `Cache-Control: public, max-age=31536000, immutable`.
- Ensure CSP allows `'wasm-unsafe-eval'` (narrower and safer than full `'unsafe-eval'`) on routes rendering the 3D viewer.
- Use **PMNDRS / Three.js official loader APIs** with `ktx2Loader.detectSupport(gl)` so textures transcode natively to device GPU format (ASTC on iOS/Android, BC7 on desktop, ETC2 fallback) saving ~4–6× GPU VRAM compared to PNG/JPEG!
