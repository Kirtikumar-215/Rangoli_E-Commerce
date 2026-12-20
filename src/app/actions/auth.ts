'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { getPublicEnv } from '@/lib/env';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '@/lib/validation/auth';

export interface AuthActionResult {
  ok: boolean;
  message: string;
}

export async function registerAction(
  _prevState: AuthActionResult | null,
  formData: FormData,
): Promise<AuthActionResult> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get('fullName'),
    email: formData.get('email'),
    password: formData.get('password'),
    privacyConsent: formData.get('privacyConsent') === 'on',
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? 'Please review the highlighted fields.',
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      message:
        'Supabase is not configured yet. Add credentials in .env.local to enable registration.',
    };
  }

  const { NEXT_PUBLIC_SITE_URL } = getPublicEnv();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${NEXT_PUBLIC_SITE_URL}/auth/callback`,
      data: {
        full_name: parsed.data.fullName,
      },
    },
  });

  if (error) {
    return {
      ok: false,
      message: 'Unable to complete registration. Please check your details and try again.',
    };
  }

  revalidatePath('/account');
  return {
    ok: true,
    message:
      'Registration request received. If email confirmation is enabled, check your inbox to verify your account.',
  };
}

export async function loginAction(
  _prevState: AuthActionResult | null,
  formData: FormData,
): Promise<AuthActionResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? 'Enter a valid email and password.',
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      message:
        'Supabase is not configured yet. Add credentials in .env.local to enable sign-in.',
    };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      ok: false,
      message: 'Invalid email or password.',
    };
  }

  revalidatePath('/account');
  revalidatePath('/admin');
  return { ok: true, message: 'Signed in successfully.' };
}

export async function logoutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  revalidatePath('/account');
  revalidatePath('/admin');
  redirect('/account');
}

export async function forgotPasswordAction(
  _prevState: AuthActionResult | null,
  formData: FormData,
): Promise<AuthActionResult> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get('email'),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? 'Enter a valid email address.',
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      message:
        'Supabase is not configured yet. Add credentials in .env.local to enable password recovery.',
    };
  }

  const { NEXT_PUBLIC_SITE_URL } = getPublicEnv();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${NEXT_PUBLIC_SITE_URL}/auth/callback?next=/account`,
  });

  // Always return generic message to prevent email enumeration!
  return {
    ok: true,
    message:
      'If an account exists for that email address, a password recovery link has been sent.',
  };
}

export async function updateProfileAction(
  _prevState: AuthActionResult | null,
  formData: FormData,
): Promise<AuthActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return { ok: false, message: 'Please sign in to update your profile.' };
  }

  const parsed = updateProfileSchema.safeParse({
    fullName: formData.get('fullName'),
    phone: formData.get('phone'),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? 'Please check your profile details.',
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, message: 'Supabase is not configured yet.' };
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone ? parsed.data.phone : null,
    })
    .eq('id', ctx.user.id);

  if (error) {
    return { ok: false, message: 'Could not update profile. Please try again.' };
  }

  revalidatePath('/account');
  return { ok: true, message: 'Profile updated.' };
}
