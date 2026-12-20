#!/usr/bin/env node
/**
 * RANGOLI 3D Asset Validation CLI
 * Scans `public/models/` (or supplied directory) for `.glb` assets and checks:
 * - GLB 2.0 header integrity
 * - File size budgets (desktop <= 8 MB target / mobile <= 3.5 MB target)
 * - Triangle & draw-call estimates
 * - Draco & KTX2 compression flags
 * - Self-contained embedding (zero disallowed external URIs)
 *
 * Usage:
 *   npm run assets:validate
 *   node scripts/validate-3d-assets.mjs ./path/to/models
 */
import fs from 'node:fs';
import path from 'node:path';

const GLB_MAGIC = 0x46546c67;
const GLB_JSON_CHUNK = 0x4e4f534a;

const BUDGETS = {
  desktop: { maxBytes: 8 * 1024 * 1024, hardBytes: 10 * 1024 * 1024, maxTris: 80_000 },
  mobile: { maxBytes: 3.5 * 1024 * 1024, hardBytes: 4.5 * 1024 * 1024, maxTris: 35_000 },
};

function fmt(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function collectGlbs(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...collectGlbs(full));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.glb')) results.push(full);
  }
  return results;
}

function validateFile(filePath) {
  const buf = fs.readFileSync(filePath);
  const tier = filePath.toLowerCase().includes('mobile') ? 'mobile' : 'desktop';
  const budget = BUDGETS[tier];
  const issues = [];

  if (buf.byteLength < 20) {
    return { filePath, tier, size: fmt(buf.byteLength), ok: false, issues: ['GLB_TOO_SMALL'] };
  }

  const magic = buf.readUInt32LE(0);
  const version = buf.readUInt32LE(4);
  const declared = buf.readUInt32LE(8);
  const chunkLen = buf.readUInt32LE(12);
  const chunkType = buf.readUInt32LE(16);

  if (magic !== GLB_MAGIC || version !== 2 || declared !== buf.byteLength || chunkType !== GLB_JSON_CHUNK) {
    return {
      filePath,
      tier,
      size: fmt(buf.byteLength),
      ok: false,
      issues: ['INVALID_GLB_HEADER'],
    };
  }

  const doc = JSON.parse(buf.subarray(20, 20 + chunkLen).toString('utf8'));
  const exts = Array.isArray(doc.extensionsUsed) ? doc.extensionsUsed : [];
  if (buf.byteLength > budget.hardBytes) issues.push(`ERROR: exceeds hard limit ${fmt(budget.hardBytes)}`);
  else if (buf.byteLength > budget.maxBytes) issues.push(`WARN: exceeds target ${fmt(budget.maxBytes)}`);

  for (const img of doc.images ?? []) {
    if (img.uri && !img.uri.startsWith('data:')) issues.push(`ERROR: external image URI ${img.uri}`);
  }
  for (const b of doc.buffers ?? []) {
    if (b.uri && !b.uri.startsWith('data:')) issues.push(`ERROR: external buffer URI ${b.uri}`);
  }

  let tris = 0;
  const accessors = doc.accessors ?? [];
  for (const mesh of doc.meshes ?? []) {
    for (const prim of mesh.primitives ?? []) {
      if ((prim.mode ?? 4) === 4) {
        if (typeof prim.indices === 'number' && accessors[prim.indices]?.count) {
          tris += Math.floor(accessors[prim.indices].count / 3);
        }
      }
    }
  }
  if (tris > budget.maxTris) issues.push(`WARN: ${tris} tris > ${budget.maxTris} budget`);

  const hasError = issues.some((i) => i.startsWith('ERROR:'));
  return {
    filePath,
    tier,
    size: fmt(buf.byteLength),
    tris,
    draco: exts.includes('KHR_draco_mesh_compression'),
    ktx2: exts.includes('KHR_texture_basisu'),
    sheen: exts.includes('KHR_materials_sheen'),
    ok: !hasError,
    issues,
  };
}

const targetDir = path.resolve(process.cwd(), process.argv[2] ?? 'public/models');
const files = collectGlbs(targetDir);

if (files.length === 0) {
  console.log(`[rangoli-3d] No .glb files found in ${targetDir}. (0 assets validated — awaiting client Blender exports.)`);
  process.exit(0);
}

let failed = 0;
for (const file of files) {
  const report = validateFile(file);
  const status = report.ok ? 'PASS' : 'FAIL';
  if (!report.ok) failed += 1;
  console.log(
    `[${status}] ${path.relative(process.cwd(), file)} | tier=${report.tier} | size=${report.size} | tris=${report.tris ?? '?'} | draco=${report.draco} | ktx2=${report.ktx2} | sheen=${report.sheen}`,
  );
  for (const issue of report.issues) console.log(`   - ${issue}`);
}

process.exit(failed > 0 ? 1 : 0);
