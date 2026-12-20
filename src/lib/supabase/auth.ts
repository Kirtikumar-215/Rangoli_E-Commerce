import 'server-only';

import type { User } from '@supabase/supabase-js';
import type { AppRole } from '@/types/database';
import { createSupabaseServerClient } from './server';

export interface AuthenticatedContext {
  user: User;
  roles: AppRole[];
}

/**
 * Authoritative server-side user verification.
 * Always calls `supabase.auth.getUser()` — NEVER trusts `getSession()` on the server
 * and NEVER reads roles from user-editable `user_metadata`.
 */
export async function getAuthenticatedContext(): Promise<AuthenticatedContext | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const { data: roleRows } = await supabase
    .from('user_roles')
    .select('roles(code)')
    .eq('user_id', user.id);

  const roles: AppRole[] = [];
  if (Array.isArray(roleRows)) {
    for (const row of roleRows) {
      const roleEntry = (row as { roles?: { code?: string } | Array<{ code?: string }> })
        .roles;
      const code = Array.isArray(roleEntry) ? roleEntry[0]?.code : roleEntry?.code;
      if (code) roles.push(code as AppRole);
    }
  }

  return { user, roles };
}

export function hasAnyRole(userRoles: AppRole[], allowed: AppRole[]): boolean {
  return allowed.some((r) => userRoles.includes(r));
}

export async function requireAuth(): Promise<AuthenticatedContext> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    throw new Error('UNAUTHORIZED');
  }
  return ctx;
}

export async function requireRole(allowed: AppRole[]): Promise<AuthenticatedContext> {
  const ctx = await requireAuth();
  if (!hasAnyRole(ctx.roles, allowed)) {
    throw new Error('FORBIDDEN');
  }
  return ctx;
}
