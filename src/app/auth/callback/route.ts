import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

function getSafeRedirectPath(rawNext: string | null): string {
  if (
    !rawNext ||
    !rawNext.startsWith('/') ||
    rawNext.startsWith('//') ||
    rawNext.startsWith('/\\') ||
    /[\r\n]/.test(rawNext)
  ) {
    return '/account';
  }
  return rawNext;
}

/**
 * Supabase Auth PKCE callback route for email verification & password recovery.
 * Rejects external URLs in `next` query param to prevent open-redirect attacks.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  const nextPath = getSafeRedirectPath(searchParams.get('next'));

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/account?error=supabase_not_configured`);
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${nextPath}`);
    }
  }

  return NextResponse.redirect(`${origin}/account?error=auth_callback_failed`);
}
