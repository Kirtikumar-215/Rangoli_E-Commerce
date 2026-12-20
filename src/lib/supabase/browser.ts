'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { requireSupabasePublicConfig } from '@/lib/env';

let browserClient: SupabaseClient | null = null;

/**
 * Browser Supabase client using public anon key ONLY.
 * All data access is strictly enforced by PostgreSQL Row Level Security (RLS).
 */
export function createSupabaseBrowserClient(): SupabaseClient {
  if (browserClient) return browserClient;
  const { url, anonKey } = requireSupabasePublicConfig();
  browserClient = createBrowserClient(url, anonKey);
  return browserClient;
}
