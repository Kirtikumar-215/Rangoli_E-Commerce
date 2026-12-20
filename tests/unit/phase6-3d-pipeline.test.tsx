import { execFileSync } from 'node:child_process';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ASSET_BUDGETS, build3DAssetStoragePath } from '@/lib/3d/asset-budgets';
import { validateGlbBuffer } from '@/lib/3d/asset-validator';
import {
  CAMERA_PRESETS,
  LIGHTING_PRESETS,
  isValidModelUrl,
  resolveProduct3DAsset,
} from '@/lib/3d/asset-registry';
import { Progressive3DViewer } from '@/components/3d/progressive-3d-viewer';
import { ViewerErrorBoundary } from '@/components/3d/viewer-error-boundary';
import { PREVIEW_STOREFRONT_PRODUCTS } from '@/constants/preview-catalog';

/**
 * Helper to construct minimal valid GLB 2.0 binary buffers STRICTLY in memory
 * for validator unit testing (never written or claimed as real saree models!).
 */
function buildSyntheticGlb(jsonDoc: Record<string, unknown>, extraPadBytes = 0): Uint8Array {
  const rawJson = new TextEncoder().encode(JSON.stringify(jsonDoc));
  const paddedLen = Math.ceil(rawJson.byteLength / 4) * 4;
  const totalLen = 12 + 8 + paddedLen + extraPadBytes;
  const buf = new Uint8Array(totalLen);
  const view = new DataView(buf.buffer);

  // Header
  view.setUint32(0, 0x46546c67, true); // "glTF"
  view.setUint32(4, 2, true); // version 2
  view.setUint32(8, totalLen, true);

  // JSON chunk header
  view.setUint32(12, paddedLen, true);
  view.setUint32(16, 0x4e4f534a, true); // "JSON"
  buf.fill(0x20, 20, 20 + paddedLen); // ASCII space padding
  buf.set(rawJson, 20);
  return buf;
}

describe('Phase 6 3D asset budgets, storage paths & binary GLB validator', () => {
  it('enforces immutable versioned storage naming and documented budgets', () => {
    expect(ASSET_BUDGETS.desktop.maxBytes).toBe(8 * 1024 * 1024);
    expect(ASSET_BUDGETS.mobile.maxBytes).toBe(3.5 * 1024 * 1024);
    expect(
      build3DAssetStoragePath({
        productId: 'prod-1',
        sku: 'rng/slk 001',
        version: 2,
        kind: 'mobile',
      }),
    ).toBe('catalog-3d/products/prod-1/v2/RNG-SLK-001-mobile.glb');
  });

  it('validates a compliant GLB 2.0 buffer and detects Draco, KTX2 & sheen extensions', () => {
    const glb = buildSyntheticGlb({
      asset: { version: '2.0' },
      extensionsUsed: [
        'KHR_draco_mesh_compression',
        'KHR_texture_basisu',
        'KHR_materials_sheen',
      ],
      meshes: [{ primitives: [{ mode: 4, indices: 0 }] }],
      accessors: [{ count: 3000 }], // 1000 tris
      materials: [{ name: 'Silk' }],
      textures: [{ source: 0 }],
    });

    const report = validateGlbBuffer(glb, 'desktop');
    expect(report.valid).toBe(true);
    expect(report.gltfVersion).toBe(2);
    expect(report.estimatedTriangles).toBe(1000);
    expect(report.hasDraco).toBe(true);
    expect(report.hasKtx2).toBe(true);
    expect(report.hasSheen).toBe(true);
    expect(report.issues).toEqual([]);
  });

  it('rejects corrupt magic bytes, external unsafe URIs, and oversized mobile buffers', () => {
    const badMagic = new Uint8Array(32);
    expect(validateGlbBuffer(badMagic).valid).toBe(false);

    const extUri = buildSyntheticGlb({
      asset: { version: '2.0' },
      images: [{ uri: 'https://untrusted.example/tex.png' }],
    });
    const extReport = validateGlbBuffer(extUri, 'desktop');
    expect(extReport.valid).toBe(false);
    expect(extReport.issues.some((i) => i.code === 'EXTERNAL_IMAGE_URI')).toBe(true);

    const oversizedMobile = buildSyntheticGlb(
      { asset: { version: '2.0' } },
      Math.ceil(4.6 * 1024 * 1024),
    );
    const sizeReport = validateGlbBuffer(oversizedMobile, 'mobile');
    expect(sizeReport.valid).toBe(false);
    expect(sizeReport.issues.some((i) => i.code === 'SIZE_HARD_LIMIT')).toBe(true);
  });

  it('maps products cleanly, rejects invalid model URLs & never claims cloth physics', () => {
    const no3d = PREVIEW_STOREFRONT_PRODUCTS.find((p) => !p.has3D)!;
    expect(resolveProduct3DAsset(no3d)).toBeNull();

    const with3dPending = PREVIEW_STOREFRONT_PRODUCTS.find((p) => p.has3D)!;
    const pending = resolveProduct3DAsset(with3dPending);
    expect(pending?.status).toBe('pending_client_glb');
    expect(pending?.desktopUrl).toBeNull();
    expect(pending?.supportsClothPhysics).toBe(false);

    const ready = resolveProduct3DAsset({
      ...with3dPending,
      glbUrl: '/models/test-desktop.glb',
      glbMobileUrl: '/models/test-mobile.glb',
    });
    expect(ready?.status).toBe('ready');
    expect(ready?.mobileUrl).toBe('/models/test-mobile.glb');
    expect(ready?.supportsClothPhysics).toBe(false);

    expect(isValidModelUrl('/models/saree.glb')).toBe(true);
    expect(isValidModelUrl('javascript:alert(1)')).toBe(false);
    expect(isValidModelUrl('http://insecure.example/a.glb')).toBe(false);
    expect(CAMERA_PRESETS.map((p) => p.id)).toEqual(['front', 'side', 'back', 'detail']);
    expect(Object.keys(LIGHTING_PRESETS)).toEqual(['ivory_daylight', 'festive_evening']);
  });

  it('CLI validator runs cleanly on empty public/models directory', () => {
    const out = execFileSync('node', ['scripts/validate-3d-assets.mjs'], {
      encoding: 'utf8',
    });
    expect(out).toMatch(/No \.glb files found|0 assets validated/i);
  });
});

describe('Phase 6 Progressive3DViewer & ErrorBoundary resilience', () => {
  it('renders 2D fallback cleanly when a child throws inside ViewerErrorBoundary', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const Boom = () => {
      throw new Error('Corrupted GLB');
    };
    const onError = vi.fn();

    render(
      <ViewerErrorBoundary fallback={<div>2D Safe Fallback</div>} onError={onError}>
        <Boom />
      </ViewerErrorBoundary>,
    );

    expect(screen.getByText('2D Safe Fallback')).toBeInTheDocument();
    expect(onError).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it('keeps initial render strictly 2D and falls back gracefully without WebGL 2', () => {
    render(
      <Progressive3DViewer
        posterSrc="/images/products/sample-01-burgundy.jpg"
        posterAlt="Test saree poster"
        modelUrl="/models/sample-saree-desktop.glb"
      />,
    );

    expect(screen.getByText(/Interactive 3D Available/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Launch 3D Studio/i }));
    expect(screen.getByText(/2D Editorial View Active/i)).toBeInTheDocument();
  });
});
