import 'server-only';

import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabasePublicConfig } from '@/lib/env';

/**
 * Server Component / Server Action / Route Handler Supabase client bound to request cookies.
 * Uses anon key so PostgreSQL RLS enforces the authenticated user's exact permissions.
 * Returns null gracefully when Supabase env vars are not configured yet.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  const cfg = getSupabasePublicConfig();
  if (!cfg) return null;

  const cookieStore = await cookies();

  return createServerClient(cfg.url, cfg.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, {
              ...options,
              httpOnly: true,
              sameSite: 'lax',
              secure: process.env.NODE_ENV === 'production',
            });
          }
        } catch {
          // Called from a Server Component where cookies are read-only;
          // proxy.ts handles cookie refresh for those requests.
        }
      },
    },
  });
}
