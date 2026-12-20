'use client';

import * as React from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  useGLTF,
  useProgress,
} from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  CAMERA_PRESETS,
  LIGHTING_PRESETS,
  type CameraPresetId,
  type LightingPresetId,
} from '@/lib/3d/asset-registry';

function disposeObjectResources(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of materials) {
        if (!mat) continue;
        for (const value of Object.values(mat)) {
          if (value instanceof THREE.Texture) {
            value.dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}

function ModelAsset({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const cloned = React.useMemo(() => scene.clone(true), [scene]);

  React.useEffect(() => {
    return () => {
      disposeObjectResources(cloned);
    };
  }, [cloned]);

  return <primitive object={cloned} />;
}

function ProgressBridge({ onProgress }: { onProgress: (pct: number) => void }) {
  const { progress } = useProgress();
  React.useEffect(() => {
    onProgress(Math.round(progress));
  }, [progress, onProgress]);
  return null;
}

function CameraController({
  presetId,
  zoomCommand,
  resetSignal,
  autoRotate,
  reducedMotion,
}: {
  presetId: CameraPresetId;
  zoomCommand: { seq: number; delta: number };
  resetSignal: number;
  autoRotate: boolean;
  reducedMotion: boolean;
}) {
  const { camera, invalidate } = useThree();
  const controlsRef = React.useRef<OrbitControlsImpl | null>(null);
  const goalPos = React.useRef<THREE.Vector3 | null>(null);
  const goalTarget = React.useRef<THREE.Vector3 | null>(null);
  const prevZoomSeq = React.useRef(zoomCommand.seq);
  const prevReset = React.useRef(resetSignal);

  // Set preset goal whenever viewpoint or reset changes
  React.useEffect(() => {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId) ?? CAMERA_PRESETS[0]!;
    if (prevReset.current !== resetSignal) {
      prevReset.current = resetSignal;
      const front = CAMERA_PRESETS[0]!;
      goalPos.current = new THREE.Vector3(...front.position);
      goalTarget.current = new THREE.Vector3(...front.target);
    } else {
      goalPos.current = new THREE.Vector3(...preset.position);
      goalTarget.current = new THREE.Vector3(...preset.target);
    }
    invalidate();
  }, [presetId, resetSignal, invalidate]);

  // Apply discrete Zoom In / Zoom Out command smoothly
  React.useEffect(() => {
    if (prevZoomSeq.current === zoomCommand.seq) return;
    prevZoomSeq.current = zoomCommand.seq;
    const controls = controlsRef.current;
    if (!controls) return;
    const offset = camera.position.clone().sub(controls.target);
    const nextLen = THREE.MathUtils.clamp(offset.length() + zoomCommand.delta, 1.05, 4.4);
    offset.setLength(nextLen);
    goalPos.current = controls.target.clone().add(offset);
    goalTarget.current = controls.target.clone();
    invalidate();
  }, [zoomCommand, camera, invalidate]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (goalPos.current && goalTarget.current) {
      const alpha = reducedMotion ? 1 : Math.min(1, delta * 6.5);
      camera.position.lerp(goalPos.current, alpha);
      controls.target.lerp(goalTarget.current, alpha);
      controls.update();

      const posDone = camera.position.distanceTo(goalPos.current) < 0.01;
      const tgtDone = controls.target.distanceTo(goalTarget.current) < 0.01;
      if (posDone && tgtDone) {
        goalPos.current = null;
        goalTarget.current = null;
      } else {
        invalidate();
      }
    }

    if (autoRotate && !reducedMotion) {
      invalidate();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      enableDamping={!reducedMotion}
      dampingFactor={0.07}
      autoRotate={autoRotate && !reducedMotion}
      autoRotateSpeed={0.65}
      minDistance={1.0}
      maxDistance={4.5}
      minPolarAngle={0.3}
      maxPolarAngle={Math.PI * 0.58}
      onStart={() => {
        // Immediately yield camera control to user drag/touch
        goalPos.current = null;
        goalTarget.current = null;
      }}
    />
  );
}

function ContextGuard({ onContextLost }: { onContextLost: () => void }) {
  const { gl } = useThree();
  React.useEffect(() => {
    const dom = gl.domElement;
    const handleLost = (event: Event) => {
      event.preventDefault();
      onContextLost();
    };
    dom.addEventListener('webglcontextlost', handleLost, false);
    return () => dom.removeEventListener('webglcontextlost', handleLost, false);
  }, [gl, onContextLost]);
  return null;
}

export interface SareeStageProps {
  modelUrl: string;
  presetId: CameraPresetId;
  lightingId: LightingPresetId;
  zoomCommand: { seq: number; delta: number };
  resetSignal: number;
  reducedMotion?: boolean;
  autoRotate?: boolean;
  onProgress?: (pct: number) => void;
  onContextLost: () => void;
}

/**
 * Lazy-loaded React Three Fiber v9 luxury saree studio stage.
 * - Uses `frameloop="demand"` (zero idle GPU frames when stopped).
 * - Procedural Lightformers avoid heavy external HDRI fetches.
 * - Baked single-frame contact shadow (`frames={1}`).
 * - Strict geometry/material/texture disposal on unmount.
 * - Does NOT claim real-time physical cloth simulation.
 */
export default function SareeStage({
  modelUrl,
  presetId,
  lightingId,
  zoomCommand,
  resetSignal,
  reducedMotion = false,
  autoRotate = false,
  onProgress,
  onContextLost,
}: SareeStageProps) {
  const light = LIGHTING_PRESETS[lightingId];

  React.useEffect(() => {
    return () => {
      useGLTF.clear(modelUrl);
    };
  }, [modelUrl]);

  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop="demand"
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.02,
      }}
      camera={{ position: [0, 1.15, 2.85], fov: 35, near: 0.1, far: 30 }}
    >
      <color attach="background" args={[light.background]} />
      <Environment resolution={256} frames={1}>
        <Lightformer
          intensity={light.keyIntensity}
          position={[2.5, 3.5, 2.5]}
          scale={[6, 6, 1]}
          color={light.keyColor}
        />
        <Lightformer
          intensity={light.rimIntensity}
          position={[-3, 1.8, -1.5]}
          scale={[5, 5, 1]}
          color={light.rimColor}
        />
        <Lightformer
          intensity={0.5}
          position={[0, 4, -3]}
          scale={[8, 4, 1]}
          color="#FFFFFF"
        />
      </Environment>

      <ambientLight intensity={light.ambientIntensity} />
      <directionalLight
        position={[3, 4.5, 3]}
        intensity={light.keyIntensity}
        color={light.keyColor}
      />
      <directionalLight
        position={[-2.5, 2, -2]}
        intensity={light.rimIntensity * 0.65}
        color={light.rimColor}
      />

      <React.Suspense fallback={null}>
        <ModelAsset url={modelUrl} />
        <ContactShadows opacity={0.32} scale={4.5} blur={2.4} frames={1} />
      </React.Suspense>

      {onProgress ? <ProgressBridge onProgress={onProgress} /> : null}
      <CameraController
        presetId={presetId}
        zoomCommand={zoomCommand}
        resetSignal={resetSignal}
        autoRotate={autoRotate}
        reducedMotion={reducedMotion}
      />
      <ContextGuard onContextLost={onContextLost} />
    </Canvas>
  );
}
