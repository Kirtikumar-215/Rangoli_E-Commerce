import 'server-only';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

const serviceEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
});

let serviceClient: SupabaseClient | null = null;

/**
 * PRIVILEGED SERVICE-ROLE CLIENT — SERVER ONLY!
 * Bypasses PostgreSQL RLS. ONLY use inside trusted server-side flows
 * (atomic inventory RPCs after RBAC check, verified webhooks, scheduled crons).
 * Protected by `import 'server-only'` so Next.js fails the build if imported in client code.
 */
export function createSupabaseServiceRoleClient(): SupabaseClient {
  if (serviceClient) return serviceClient;

  const parsed = serviceEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });

  if (!parsed.success) {
    throw new Error(
      'Supabase service-role credentials are not configured on the server.',
    );
  }

  serviceClient = createClient(
    parsed.data.NEXT_PUBLIC_SUPABASE_URL,
    parsed.data.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
  return serviceClient;
}
