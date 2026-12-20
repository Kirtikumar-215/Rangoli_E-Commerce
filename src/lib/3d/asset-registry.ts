import type { StorefrontProduct } from '@/types/catalog';

export type CameraPresetId = 'front' | 'side' | 'back' | 'detail';
export type LightingPresetId = 'ivory_daylight' | 'festive_evening';

export interface CameraPresetConfig {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: readonly CameraPresetConfig[] = [
  {
    id: 'front',
    label: 'Front',
    position: [0, 1.15, 2.85],
    target: [0, 0.95, 0],
  },
  {
    id: 'side',
    label: 'Side',
    position: [2.55, 1.15, 0.8],
    target: [0, 0.95, 0],
  },
  {
    id: 'back',
    label: 'Back',
    position: [0, 1.15, -2.85],
    target: [0, 0.95, 0],
  },
  {
    id: 'detail',
    label: 'Detail',
    position: [0.45, 1.18, 1.45],
    target: [0.05, 1.0, 0],
  },
] as const;

export interface LightingPresetConfig {
  id: LightingPresetId;
  label: string;
  background: string;
  ambientIntensity: number;
  keyColor: string;
  keyIntensity: number;
  rimColor: string;
  rimIntensity: number;
}

export const LIGHTING_PRESETS: Record<LightingPresetId, LightingPresetConfig> = {
  ivory_daylight: {
    id: 'ivory_daylight',
    label: 'Ivory Studio',
    background: '#F4EFE7',
    ambientIntensity: 0.55,
    keyColor: '#FFF9F0',
    keyIntensity: 1.25,
    rimColor: '#C8A46A',
    rimIntensity: 0.8,
  },
  festive_evening: {
    id: 'festive_evening',
    label: 'Evening',
    background: '#260A16',
    ambientIntensity: 0.42,
    keyColor: '#FFE8C8',
    keyIntensity: 1.45,
    rimColor: '#C8A46A',
    rimIntensity: 1.25,
  },
};

export interface ResolvedProduct3DAsset {
  status: 'ready' | 'pending_client_glb';
  productId: string;
  desktopUrl: string | null;
  mobileUrl: string | null;
  posterUrl: string;
  posterAlt: string;
  supportsClothPhysics: false;
  notes: string;
}

/**
 * Product-to-3D-model resolver.
 * - Returns `null` for products without `has3D` (strict 2D-only experience).
 * - Never invents fake `.glb` URLs when genuine client assets are not uploaded yet.
 */
export function resolveProduct3DAsset(
  product: Pick<
    StorefrontProduct,
    'id' | 'name' | 'has3D' | 'glbUrl' | 'poster3dUrl' | 'images'
  > & { glbMobileUrl?: string | null },
): ResolvedProduct3DAsset | null {
  if (!product.has3D) return null;

  const posterUrl =
    product.poster3dUrl ??
    product.images[0]?.url ??
    '/images/products/sample-01-burgundy.jpg';
  const posterAlt = `2D studio view for ${product.name}`;

  const safeDesktop = isValidModelUrl(product.glbUrl) ? product.glbUrl! : null;
  const safeMobile = isValidModelUrl(product.glbMobileUrl ?? null)
    ? product.glbMobileUrl!
    : safeDesktop;

  if (!safeDesktop) {
    return {
      status: 'pending_client_glb',
      productId: product.id,
      desktopUrl: null,
      mobileUrl: null,
      posterUrl,
      posterAlt,
      supportsClothPhysics: false,
      notes:
        'Awaiting genuine client Blender-exported GLB asset (Draco + KTX2). Static 2D imagery remains active.',
    };
  }

  return {
    status: 'ready',
    productId: product.id,
    desktopUrl: safeDesktop,
    mobileUrl: safeMobile,
    posterUrl,
    posterAlt,
    supportsClothPhysics: false,
    notes: 'Interactive 360° GLB viewer (no physical cloth simulation claimed).',
  };
}

export function isValidModelUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/models/') && /\.(glb|gltf)$/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' && /\.(glb|gltf)$/i.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}
