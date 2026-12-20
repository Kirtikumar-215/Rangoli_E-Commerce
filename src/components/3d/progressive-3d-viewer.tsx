'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import * as React from 'react';
import {
  Box,
  Eye,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Moon,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useReducedMotionPreference } from '@/hooks/use-reduced-motion';
import {
  CAMERA_PRESETS,
  type CameraPresetId,
  type LightingPresetId,
} from '@/lib/3d/asset-registry';
import { detectWebGLCapability, prefersDataSaver } from './webgl-detection';
import { ViewerErrorBoundary } from './viewer-error-boundary';
import { cn } from '@/lib/utils';

const LazySareeStage = dynamic(() => import('./saree-stage'), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      aria-live="polite"
      className="flex h-full w-full items-center justify-center bg-ivory text-charcoal"
    >
      <Loader2 className="mr-2 h-5 w-5 animate-spin text-burgundy" aria-hidden="true" />
      <span className="text-xs uppercase tracking-[0.18em]">Preparing 3D studio...</span>
    </div>
  ),
});

export interface Progressive3DViewerProps {
  posterSrc: string;
  posterAlt: string;
  /** Desktop GLB asset URL (<= 8 MB target). */
  modelUrl?: string;
  /** Optional mobile LOD GLB asset URL (<= 3.5 MB target). */
  mobileModelUrl?: string;
  className?: string;
}

/**
 * Progressive-enhancement luxury 3D saree viewer (Phase 6):
 * - Renders accessible 2D poster first (zero Three.js bytes on initial page load).
 * - Checks WebGL 2 capability, Save-Data preference, and prefers-reduced-motion.
 * - Provides 360° drag/touch orbit, viewpoint presets (Front/Side/Back/Detail),
 *   Ivory Studio / Evening lighting moods, zoom in/out, reset camera, optional
 *   auto-rotate (off by default & disabled under reduced motion), and keyboard shortcuts.
 * - Falls back seamlessly to 2D on WebGL failure, context loss, or invalid/corrupt GLB.
 * - Never pretends a static image or placeholder box is an interactive 3D saree model,
 *   and never claims real-time cloth physics simulation.
 */
export function Progressive3DViewer({
  posterSrc,
  posterAlt,
  modelUrl,
  mobileModelUrl,
  className,
}: Progressive3DViewerProps) {
  const prefersReducedMotion = useReducedMotionPreference();
  const [activated, setActivated] = React.useState(false);
  const [webglStatus, setWebglStatus] = React.useState<'idle' | 'ready' | 'fallback'>(
    'idle',
  );
  const [loadError, setLoadError] = React.useState(false);
  const [contextLost, setContextLost] = React.useState(false);
  const [loadProgress, setLoadProgress] = React.useState(0);

  const [presetId, setPresetId] = React.useState<CameraPresetId>('front');
  const [lightingId, setLightingId] = React.useState<LightingPresetId>('ivory_daylight');
  const [autoRotate, setAutoRotate] = React.useState(false);
  const [zoomCommand, setZoomCommand] = React.useState({ seq: 0, delta: 0 });
  const [resetSignal, setResetSignal] = React.useState(0);

  const saveData = React.useSyncExternalStore(
    () => () => {},
    () => prefersDataSaver(),
    () => false,
  );

  const isMobileViewport = React.useSyncExternalStore(
    () => () => {},
    () => window.innerWidth < 768,
    () => false,
  );

  const resolvedModelUrl = isMobileViewport
    ? (mobileModelUrl ?? modelUrl)
    : modelUrl;

  const handleActivate = () => {
    const capability = detectWebGLCapability();
    if (!capability.supported) {
      setWebglStatus('fallback');
      return;
    }
    setLoadError(false);
    setContextLost(false);
    setWebglStatus('ready');
    setActivated(true);
  };

  const handleReset = () => {
    setPresetId('front');
    setAutoRotate(false);
    setResetSignal((n) => n + 1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!activated || !resolvedModelUrl) return;
    if (e.key === 'ArrowRight') {
      const idx = CAMERA_PRESETS.findIndex((p) => p.id === presetId);
      setPresetId(CAMERA_PRESETS[(idx + 1) % CAMERA_PRESETS.length]!.id);
    } else if (e.key === 'ArrowLeft') {
      const idx = CAMERA_PRESETS.findIndex((p) => p.id === presetId);
      setPresetId(
        CAMERA_PRESETS[(idx - 1 + CAMERA_PRESETS.length) % CAMERA_PRESETS.length]!.id,
      );
    } else if (e.key === '+' || e.key === '=') {
      setZoomCommand((z) => ({ seq: z.seq + 1, delta: -0.45 }));
    } else if (e.key === '-') {
      setZoomCommand((z) => ({ seq: z.seq + 1, delta: 0.45 }));
    } else if (e.key.toLowerCase() === 'r') {
      handleReset();
    } else if (e.key === 'Escape') {
      setActivated(false);
    }
  };

  const show2DFallback = webglStatus === 'fallback' || contextLost || loadError;

  const fallbackView = (
    <div className="relative h-full w-full overflow-hidden bg-burgundy-deep">
      <Image
        src={posterSrc}
        alt={posterAlt}
        fill
        sizes="(max-width: 1024px) 100vw, 50vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-burgundy-deep/85 via-burgundy-deep/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-2 p-5 text-ivory">
        <Badge variant="gold">
          <Eye className="h-3 w-3" aria-hidden="true" />
          2D Editorial View Active
        </Badge>
        <p className="max-w-md text-xs leading-relaxed text-ivory/90">
          {contextLost
            ? 'Your graphics context was interrupted, so we switched smoothly to our high-resolution 2D view.'
            : loadError
              ? 'This 3D model could not be loaded cleanly. Full 2D photography remains available.'
              : 'Interactive 3D requires WebGL 2. You can browse every saree smoothly in high-resolution 2D.'}
        </p>
      </div>
    </div>
  );

  return (
    <div
      data-slot="progressive-3d-viewer"
      tabIndex={activated && resolvedModelUrl ? 0 : undefined}
      onKeyDown={handleKeyDown}
      aria-label="Interactive 3D saree viewer"
      className={cn(
        'relative h-[280px] w-full overflow-hidden border border-gold/40 bg-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy sm:h-auto sm:aspect-[4/3]',
        className,
      )}
    >
      {show2DFallback ? (
        fallbackView
      ) : activated && resolvedModelUrl ? (
        <div className="relative h-full w-full">
          <ViewerErrorBoundary
            fallback={fallbackView}
            onError={() => {
              setLoadError(true);
              setWebglStatus('fallback');
            }}
          >
            <LazySareeStage
              modelUrl={resolvedModelUrl}
              presetId={presetId}
              lightingId={lightingId}
              zoomCommand={zoomCommand}
              resetSignal={resetSignal}
              reducedMotion={prefersReducedMotion}
              autoRotate={autoRotate}
              onProgress={setLoadProgress}
              onContextLost={() => setContextLost(true)}
            />
          </ViewerErrorBoundary>

          {/* Loading progress indicator */}
          {loadProgress > 0 && loadProgress < 100 ? (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute inset-x-4 top-4 border border-gold/50 bg-ivory/95 px-3 py-2 text-xs text-charcoal"
            >
              <div className="flex items-center justify-between">
                <span className="uppercase tracking-[0.14em]">Loading 3D Asset</span>
                <span className="tabular-price">{loadProgress}%</span>
              </div>
              <div className="mt-1.5 h-1 w-full bg-beige">
                <div
                  className="h-full bg-burgundy transition-all"
                  style={{ width: `${loadProgress}%` }}
                />
              </div>
            </div>
          ) : null}

          {/* Top Bar: Viewpoint label + Lighting + Exit to 2D */}
          <div className="absolute inset-x-2.5 top-2.5 flex flex-wrap items-center justify-between gap-2">
            <Badge variant="gold">360° Studio View</Badge>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={
                  lightingId === 'ivory_daylight'
                    ? 'Switch to festive evening lighting'
                    : 'Switch to ivory studio lighting'
                }
                onClick={() =>
                  setLightingId((l) =>
                    l === 'ivory_daylight' ? 'festive_evening' : 'ivory_daylight',
                  )
                }
                className="inline-flex h-8 items-center gap-1 border border-border-warm bg-ivory/95 px-2.5 text-[0.65rem] font-medium uppercase tracking-[0.1em] text-charcoal hover:bg-white cursor-pointer"
              >
                {lightingId === 'ivory_daylight' ? (
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{lightingId === 'ivory_daylight' ? 'Evening' : 'Ivory'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActivated(false)}
                className="inline-flex h-8 items-center border border-border-warm bg-ivory/95 px-2.5 text-[0.65rem] font-medium uppercase tracking-[0.1em] text-burgundy hover:bg-white cursor-pointer"
              >
                2D View
              </button>
            </div>
          </div>

          {/* Bottom Interactive Control Bar */}
          <div className="absolute inset-x-2.5 bottom-2.5 flex flex-wrap items-center justify-between gap-2 border border-border-warm bg-ivory/95 p-1.5">
            <div className="flex flex-wrap gap-1" role="group" aria-label="Camera angles">
              {CAMERA_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={presetId === preset.id}
                  onClick={() => setPresetId(preset.id)}
                  className={cn(
                    'min-h-[30px] px-2.5 text-[0.62rem] font-medium uppercase tracking-[0.12em] transition-colors cursor-pointer',
                    presetId === preset.id
                      ? 'bg-burgundy text-ivory'
                      : 'text-charcoal hover:bg-beige',
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoomCommand((z) => ({ seq: z.seq + 1, delta: -0.45 }))}
                className="flex h-7 w-7 items-center justify-center text-charcoal hover:bg-beige cursor-pointer"
              >
                <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoomCommand((z) => ({ seq: z.seq + 1, delta: 0.45 }))}
                className="flex h-7 w-7 items-center justify-center text-charcoal hover:bg-beige cursor-pointer"
              >
                <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Reset camera"
                onClick={handleReset}
                className="flex h-7 w-7 items-center justify-center text-charcoal hover:bg-beige cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={autoRotate ? 'Pause rotation' : 'Auto-rotate saree'}
                aria-pressed={autoRotate}
                disabled={prefersReducedMotion}
                onClick={() => setAutoRotate((r) => !r)}
                title={
                  prefersReducedMotion
                    ? 'Auto-rotate disabled (reduced motion preference)'
                    : undefined
                }
                className="flex h-7 w-7 items-center justify-center text-charcoal hover:bg-beige disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                {autoRotate ? (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      ) : activated && !resolvedModelUrl ? (
        <div className="relative h-full w-full">
          <Image
            src={posterSrc}
            alt={posterAlt}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
          <div className="absolute inset-0 flex flex-col justify-between bg-burgundy-deep/75 p-5 text-ivory">
            <Badge variant="gold" className="w-fit">
              <Box className="h-3 w-3" aria-hidden="true" />
              WebGL 2 Ready · No GLB Loaded Yet
            </Badge>
            <div className="max-w-md space-y-2.5">
              <p className="font-serif text-2xl leading-snug">
                3D Pipeline Verified on This Device
              </p>
              <p className="text-xs leading-relaxed text-ivory/90">
                Your device supports WebGL 2. Client Blender-authored saree{' '}
                <code className="text-gold">.glb</code> assets (Desktop ≤ 8 MB · Mobile ≤
                3.5 MB) are not uploaded yet — no fake placeholder object or cloth physics
                claim is shown.
              </p>
              <Button
                variant="outline-light"
                size="sm"
                onClick={() => setActivated(false)}
              >
                Return to 2D Preview
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative h-full w-full">
          <Image
            src={posterSrc}
            alt={posterAlt}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-burgundy-deep/85 via-burgundy-deep/25 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-2.5 p-5 text-ivory">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="gold">
                <Box className="h-3 w-3" aria-hidden="true" />
                {resolvedModelUrl ? 'Interactive 3D Available' : '3D Architecture Ready'}
              </Badge>
              {saveData ? (
                <Badge variant="neutral">Data Saver Detected</Badge>
              ) : null}
            </div>
            <p className="max-w-md text-xs leading-relaxed text-ivory/90">
              {resolvedModelUrl
                ? 'Load on demand for 360° drag/touch inspection, ivory studio lighting, and viewpoint presets. Full 2D gallery works without WebGL.'
                : 'Zero Three.js JavaScript downloads until you opt in. Full 2D saree browsing works seamlessly without WebGL.'}
            </p>
            <Button variant="gold" size="sm" onClick={handleActivate}>
              {resolvedModelUrl ? 'Launch 3D Studio' : 'Check 3D Capability'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
