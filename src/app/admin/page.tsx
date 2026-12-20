import Link from 'next/link';
import type { Metadata } from 'next';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { isSupabaseConfigured } from '@/lib/env';
import { getAuthenticatedContext, hasAnyRole } from '@/lib/supabase/auth';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Admin Workspace',
};

const STAFF_ROLES = ['store_staff', 'inventory_manager', 'admin', 'super_admin'] as const;

/**
 * Protected Admin Shell (Phase 3 server-side RBAC gate).
 * NEVER relies on proxy.ts alone — independently checks getUser() + DB user_roles!
 * Full Admin operational dashboard UI arrives in Phase 6.
 */
export default async function AdminPage() {
  const configured = isSupabaseConfigured();
  const ctx = configured ? await getAuthenticatedContext() : null;
  const authorized = ctx !== null && hasAnyRole(ctx.roles, [...STAFF_ROLES]);

  return (
    <main id="main-content" className="flex min-h-screen items-center bg-ivory py-20">
      <Container width="narrow" className="space-y-6 border border-border-warm bg-white p-10">
        {!configured ? (
          <>
            <Badge variant="subtle">Supabase Not Configured</Badge>
            <SectionHeading
              as="h1"
              title="Admin Workspace Locked"
              description="Database and authentication credentials are not configured yet. Access stays closed by default until Supabase Auth, user_roles, and full admin operational modules are provisioned."
            />
          </>
        ) : !ctx ? (
          <>
            <Badge variant="burgundy">Authentication Required</Badge>
            <SectionHeading
              as="h1"
              title="Sign In Required"
              description="Please sign in with an authorized staff or administrator account."
            />
            <Link href="/account" className={cn(buttonVariants({ variant: 'primary' }))}>
              Go to Sign In
            </Link>
          </>
        ) : !authorized ? (
          <>
            <Badge variant="error">403 · Access Denied</Badge>
            <SectionHeading
              as="h1"
              title="Insufficient Permissions"
              description="Your account does not hold staff or administrator privileges. Customers cannot access internal operations."
            />
          </>
        ) : (
          <>
            <Badge variant="success">Authorized · Operations UI Pending</Badge>
            <SectionHeading
              as="h1"
              title="Admin Workspace Ready"
              description="Server-side RBAC and database role verification succeeded. Full catalogue, inventory, order, and payment operations UI remain planned for post-staging operational rollout."
            />
            <div className="flex flex-wrap gap-2">
              {ctx.roles.map((r) => (
                <Badge key={r} variant="burgundy">
                  {r}
                </Badge>
              ))}
            </div>
          </>
        )}

        <div className="pt-2">
          <Link href="/" className={cn(buttonVariants({ variant: 'outline' }))}>
            Return to Storefront
          </Link>
        </div>
      </Container>
    </main>
  );
}
