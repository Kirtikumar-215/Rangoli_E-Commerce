import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { getSupabasePublicConfig } from '@/lib/env';

/**
 * Next.js 16 lightweight network boundary (replaces deprecated middleware.ts).
 * - Always attaches baseline security headers.
 * - Refreshes Supabase SSR cookies using getClaims() when Supabase env is configured.
 * - NOTE: Coarse route redirects here are NEVER a substitute for server-side
 *   getUser() + RBAC + PostgreSQL RLS authorization inside pages, actions, and APIs!
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const applyHeaders = (res: NextResponse) => {
    res.headers.set('X-Content-Type-Options', 'nosniff');
    res.headers.set('X-Frame-Options', 'DENY');
    res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    return res;
  };

  const cfg = getSupabasePublicConfig();
  if (!cfg) {
    return applyHeaders(response);
  }

  const supabase = createServerClient(cfg.url, cfg.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, {
            ...options,
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
          });
        }
      },
    },
  });

  // Lightweight JWT validation for session refresh only; mutating handlers MUST call getUser().
  const { data } = await supabase.auth.getClaims();
  const isAuthenticated = Boolean(data?.claims?.sub);
  const path = request.nextUrl.pathname;

  if (!isAuthenticated && (path.startsWith('/account/') || path.startsWith('/admin/'))) {
    const loginUrl = new URL('/account', request.url);
    loginUrl.searchParams.set('next', path);
    return applyHeaders(NextResponse.redirect(loginUrl));
  }

  return applyHeaders(response);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|avif|wasm|glb)$).*)',
  ],
};
