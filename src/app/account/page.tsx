import type { Metadata } from 'next';
import Link from 'next/link';
import { AnnouncementBar } from '@/components/layout/announcement-bar';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AuthPanel } from '@/components/auth/auth-panel';
import { isSupabaseConfigured } from '@/lib/env';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { logoutAction } from '@/app/actions/auth';
import type { ProfileRow } from '@/types/database';

export const metadata: Metadata = {
  title: 'My Account',
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const configured = isSupabaseConfigured();
  const ctx = configured ? await getAuthenticatedContext() : null;

  let profile: ProfileRow | null = null;
  if (ctx) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase!
      .from('profiles')
      .select('id, email, full_name, phone, is_active, privacy_consent_at, consent_version, deleted_at, created_at, updated_at')
      .eq('id', ctx.user.id)
      .maybeSingle();
    profile = (data as ProfileRow | null) ?? null;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar />
      <Header />
      <main id="main-content" className="flex-1 py-16 lg:py-24">
        <Container width="narrow" className="space-y-8">
          <SectionHeading
            as="h1"
            eyebrow="Customer Account"
            title={ctx ? 'Welcome back' : 'Sign In or Register'}
            description="Backed by Supabase Auth SSR cookies and PostgreSQL Row Level Security."
          />

          {ctx ? (
            <div className="space-y-6 border border-border-warm bg-white p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-4">
                <div>
                  <p className="font-serif text-2xl text-charcoal">
                    {profile?.full_name || ctx.user.email}
                  </p>
                  <p className="text-sm text-umber">{ctx.user.email}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {ctx.roles.map((r) => (
                    <Badge key={r} variant="burgundy">
                      {r}
                    </Badge>
                  ))}
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-gold-ink">
                    Phone
                  </dt>
                  <dd className="mt-1 text-charcoal">{profile?.phone || 'Not provided'}</dd>
                </div>
                <div>
                  <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-gold-ink">
                    Email Verified
                  </dt>
                  <dd className="mt-1 text-charcoal">
                    {ctx.user.email_confirmed_at ? 'Verified' : 'Pending verification'}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/account/orders"
                  className="inline-flex min-h-[44px] items-center justify-center border border-burgundy bg-burgundy px-6 text-[0.72rem] font-medium uppercase tracking-[0.14em] text-ivory hover:bg-burgundy-deep"
                >
                  View Order History
                </Link>
                <form action={logoutAction}>
                  <Button type="submit" variant="outline">
                    Sign Out
                  </Button>
                </form>
              </div>
            </div>
          ) : (
            <AuthPanel configured={configured} initialError={error} />
          )}
        </Container>
      </main>
      <Footer />
    </div>
  );
}
