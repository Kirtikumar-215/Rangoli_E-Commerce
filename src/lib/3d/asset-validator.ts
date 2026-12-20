import { ASSET_BUDGETS, type AssetLodTier, formatBytes } from './asset-budgets';

export interface GlbValidationIssue {
  level: 'error' | 'warning';
  code: string;
  message: string;
}

export interface GlbValidationReport {
  valid: boolean;
  tier: AssetLodTier;
  byteLength: number;
  byteLengthFormatted: string;
  gltfVersion: number | null;
  meshCount: number;
  primitiveCount: number;
  estimatedTriangles: number;
  materialCount: number;
  textureCount: number;
  animationCount: number;
  extensionsUsed: string[];
  hasDraco: boolean;
  hasKtx2: boolean;
  hasSheen: boolean;
  issues: GlbValidationIssue[];
}

const GLB_MAGIC = 0x46546c67; // ASCII "glTF"
const GLB_JSON_CHUNK = 0x4e4f534a; // ASCII "JSON"

interface GltfAccessor {
  count?: number;
}

interface GltfPrimitive {
  indices?: number;
  mode?: number;
  attributes?: { POSITION?: number };
}

interface GltfDocument {
  asset?: { version?: string };
  extensionsUsed?: string[];
  meshes?: Array<{ primitives?: GltfPrimitive[] }>;
  materials?: Array<Record<string, unknown>>;
  textures?: Array<Record<string, unknown>>;
  images?: Array<{ uri?: string; mimeType?: string }>;
  buffers?: Array<{ uri?: string; byteLength?: number }>;
  animations?: Array<Record<string, unknown>>;
  accessors?: GltfAccessor[];
}

/**
 * Pure binary GLB 2.0 validator (zero external dependencies; works in Node CLI, Vitest & server).
 * Verifies header magic, JSON chunk, budgets, PBR extensions, compression, and unsafe external URIs.
 */
export function validateGlbBuffer(
  buffer: ArrayBuffer | Uint8Array,
  tier: AssetLodTier = 'desktop',
): GlbValidationReport {
  const bytes =
    buffer instanceof Uint8Array
      ? buffer
      : new Uint8Array(buffer);
  const issues: GlbValidationIssue[] = [];
  const budget = ASSET_BUDGETS[tier];

  const baseReport = (overrides: Partial<GlbValidationReport>): GlbValidationReport => ({
    valid: issues.every((i) => i.level !== 'error'),
    tier,
    byteLength: bytes.byteLength,
    byteLengthFormatted: formatBytes(bytes.byteLength),
    gltfVersion: null,
    meshCount: 0,
    primitiveCount: 0,
    estimatedTriangles: 0,
    materialCount: 0,
    textureCount: 0,
    animationCount: 0,
    extensionsUsed: [],
    hasDraco: false,
    hasKtx2: false,
    hasSheen: false,
    issues,
    ...overrides,
  });

  if (bytes.byteLength < 20) {
    issues.push({
      level: 'error',
      code: 'GLB_TOO_SMALL',
      message: 'File is smaller than the 20-byte GLB 2.0 minimum header.',
    });
    return baseReport({ valid: false });
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  const declaredLength = view.getUint32(8, true);

  if (magic !== GLB_MAGIC) {
    issues.push({
      level: 'error',
      code: 'INVALID_MAGIC',
      message: 'Invalid GLB magic bytes (expected ASCII "glTF").',
    });
    return baseReport({ valid: false });
  }

  if (version !== 2) {
    issues.push({
      level: 'error',
      code: 'UNSUPPORTED_VERSION',
      message: `Unsupported GLB version ${version} (expected glTF 2.0).`,
    });
    return baseReport({ valid: false, gltfVersion: version });
  }

  if (declaredLength !== bytes.byteLength) {
    issues.push({
      level: 'error',
      code: 'TRUNCATED_GLB',
      message: `Declared byte length (${declaredLength}) does not match actual buffer (${bytes.byteLength}).`,
    });
    return baseReport({ valid: false, gltfVersion: version });
  }

  const chunkLength = view.getUint32(12, true);
  const chunkType = view.getUint32(16, true);
  if (chunkType !== GLB_JSON_CHUNK || 20 + chunkLength > bytes.byteLength) {
    issues.push({
      level: 'error',
      code: 'MISSING_JSON_CHUNK',
      message: 'First GLB chunk must be a valid embedded JSON manifest.',
    });
    return baseReport({ valid: false, gltfVersion: version });
  }

  let doc: GltfDocument;
  try {
    const jsonBytes = bytes.subarray(20, 20 + chunkLength);
    const jsonText = new TextDecoder('utf-8').decode(jsonBytes);
    doc = JSON.parse(jsonText) as GltfDocument;
  } catch {
    issues.push({
      level: 'error',
      code: 'INVALID_JSON',
      message: 'Embedded glTF JSON chunk could not be parsed.',
    });
    return baseReport({ valid: false, gltfVersion: version });
  }

  // Size budget checks
  if (bytes.byteLength > budget.hardFailBytes) {
    issues.push({
      level: 'error',
      code: 'SIZE_HARD_LIMIT',
      message: `${tier} GLB (${formatBytes(bytes.byteLength)}) exceeds hard limit (${formatBytes(budget.hardFailBytes)}).`,
    });
  } else if (bytes.byteLength > budget.maxBytes) {
    issues.push({
      level: 'warning',
      code: 'SIZE_TARGET_EXCEEDED',
      message: `${tier} GLB (${formatBytes(bytes.byteLength)}) exceeds target budget (${formatBytes(budget.maxBytes)}).`,
    });
  }

  // Guard against unsafe external URIs inside self-contained GLB packages
  for (const buf of doc.buffers ?? []) {
    if (buf.uri && !buf.uri.startsWith('data:')) {
      issues.push({
        level: 'error',
        code: 'EXTERNAL_BUFFER_URI',
        message: `GLB must be self-contained; disallowed external buffer URI: ${buf.uri}`,
      });
    }
  }
  for (const img of doc.images ?? []) {
    if (img.uri && !img.uri.startsWith('data:')) {
      issues.push({
        level: 'error',
        code: 'EXTERNAL_IMAGE_URI',
        message: `GLB must embed textures; disallowed external image URI: ${img.uri}`,
      });
    }
  }

  const extensionsUsed = Array.isArray(doc.extensionsUsed) ? doc.extensionsUsed : [];
  const hasDraco = extensionsUsed.includes('KHR_draco_mesh_compression');
  const hasKtx2 = extensionsUsed.includes('KHR_texture_basisu');
  const hasSheen = extensionsUsed.includes('KHR_materials_sheen');

  const meshes = doc.meshes ?? [];
  const accessors = doc.accessors ?? [];
  let primitiveCount = 0;
  let estimatedTriangles = 0;

  for (const mesh of meshes) {
    for (const prim of mesh.primitives ?? []) {
      primitiveCount += 1;
      const mode = prim.mode ?? 4; // 4 = TRIANGLES
      if (mode === 4) {
        if (typeof prim.indices === 'number' && accessors[prim.indices]?.count) {
          estimatedTriangles += Math.floor((accessors[prim.indices]?.count ?? 0) / 3);
        } else if (
          typeof prim.attributes?.POSITION === 'number' &&
          accessors[prim.attributes.POSITION]?.count
        ) {
          estimatedTriangles += Math.floor(
            (accessors[prim.attributes.POSITION]?.count ?? 0) / 3,
          );
        }
      }
    }
  }

  if (estimatedTriangles > budget.maxTriangles) {
    issues.push({
      level: 'warning',
      code: 'TRIANGLE_BUDGET_EXCEEDED',
      message: `Estimated ${estimatedTriangles.toLocaleString('en-IN')} triangles exceeds ${tier} budget (${budget.maxTriangles.toLocaleString('en-IN')}).`,
    });
  }

  if (primitiveCount > budget.maxDrawCalls) {
    issues.push({
      level: 'warning',
      code: 'DRAW_CALL_BUDGET_EXCEEDED',
      message: `${primitiveCount} primitives may exceed ${tier} draw-call target (${budget.maxDrawCalls}).`,
    });
  }

  if (!hasDraco && estimatedTriangles > 10_000) {
    issues.push({
      level: 'warning',
      code: 'MISSING_DRACO',
      message: 'Recommend KHR_draco_mesh_compression via gltf-transform for meshes >10k tris.',
    });
  }

  if ((doc.textures?.length ?? 0) > 0 && !hasKtx2) {
    issues.push({
      level: 'warning',
      code: 'MISSING_KTX2',
      message: 'Recommend KHR_texture_basisu (KTX2) compression to reduce mobile GPU VRAM.',
    });
  }

  if ((doc.animations?.length ?? 0) > 1) {
    issues.push({
      level: 'warning',
      code: 'MULTIPLE_ANIMATIONS',
      message: 'Budget allows at most 1 subtle looping clip per saree GLB.',
    });
  }

  return baseReport({
    valid: issues.every((i) => i.level !== 'error'),
    gltfVersion: version,
    meshCount: meshes.length,
    primitiveCount,
    estimatedTriangles,
    materialCount: doc.materials?.length ?? 0,
    textureCount: doc.textures?.length ?? 0,
    animationCount: doc.animations?.length ?? 0,
    extensionsUsed,
    hasDraco,
    hasKtx2,
    hasSheen,
  });
}
