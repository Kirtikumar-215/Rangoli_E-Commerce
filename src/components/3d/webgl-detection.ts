export interface WebGLCapability {
  supported: boolean;
  reason?: 'no_webgl2' | 'software_renderer' | 'ssr';
  renderer?: string;
}

/**
 * Detects WebGL 2 availability while filtering out slow software fallbacks
 * so low-tier devices receive the fast 2D fallback gallery cleanly.
 */
export function detectWebGLCapability(): WebGLCapability {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { supported: false, reason: 'ssr' };
  }

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', {
      failIfMajorPerformanceCaveat: false,
    });
    if (!gl) {
      return { supported: false, reason: 'no_webgl2' };
    }

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL))
      : '';

    const isSoftware = /swiftshader|llvmpipe|software|microsoft basic render/i.test(
      renderer,
    );

    const loseExt = gl.getExtension('WEBGL_lose_context');
    loseExt?.loseContext();

    if (isSoftware) {
      return { supported: false, reason: 'software_renderer', renderer };
    }

    return { supported: true, renderer };
  } catch {
    return { supported: false, reason: 'no_webgl2' };
  }
}

export function prefersDataSaver(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } })
    .connection;
  return Boolean(conn?.saveData);
}
