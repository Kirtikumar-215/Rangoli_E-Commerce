'use client';

import * as React from 'react';
import {
  forgotPasswordAction,
  loginAction,
  registerAction,
  type AuthActionResult,
} from '@/app/actions/auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type AuthTab = 'login' | 'register' | 'forgot';

export interface AuthPanelProps {
  configured: boolean;
  initialError?: string;
}

export function AuthPanel({ configured, initialError }: AuthPanelProps) {
  const [tab, setTab] = React.useState<AuthTab>('login');
  const [loginState, loginFormAction, loginPending] = React.useActionState<
    AuthActionResult | null,
    FormData
  >(loginAction, null);
  const [regState, regFormAction, regPending] = React.useActionState<
    AuthActionResult | null,
    FormData
  >(registerAction, null);
  const [forgotState, forgotFormAction, forgotPending] = React.useActionState<
    AuthActionResult | null,
    FormData
  >(forgotPasswordAction, null);

  const activeState =
    tab === 'login' ? loginState : tab === 'register' ? regState : forgotState;

  return (
    <div className="space-y-6 border border-border-warm bg-white p-6 sm:p-10">
      {!configured ? (
        <div
          role="note"
          className="space-y-1 border border-warning/35 bg-warning/10 p-4 text-xs leading-relaxed text-charcoal"
        >
          <p className="font-medium uppercase tracking-[0.12em] text-warning">
            Supabase Credentials Not Configured
          </p>
          <p>
            Authentication UI is wired to real Supabase Auth Server Actions (zero
            localStorage fake auth). Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
            <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in <code>.env.local</code> to
            activate live sign-in.
          </p>
        </div>
      ) : null}

      {initialError ? (
        <p
          role="alert"
          className="border border-error/30 bg-error/10 px-4 py-3 text-xs text-error"
        >
          {initialError === 'supabase_not_configured'
            ? 'Supabase environment variables are not configured yet.'
            : 'Authentication callback could not be verified. Please try signing in again.'}
        </p>
      ) : null}

      <div role="tablist" aria-label="Account authentication" className="flex border-b border-border-subtle">
        {(
          [
            ['login', 'Sign In'],
            ['register', 'Register'],
            ['forgot', 'Recover'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              'min-h-[44px] flex-1 border-b-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer',
              tab === id
                ? 'border-burgundy text-burgundy'
                : 'border-transparent text-umber hover:text-charcoal',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {activeState ? (
        <p
          role={activeState.ok ? 'status' : 'alert'}
          className={cn(
            'border px-4 py-3 text-xs leading-relaxed',
            activeState.ok
              ? 'border-success/30 bg-success/10 text-success'
              : 'border-error/30 bg-error/10 text-error',
          )}
        >
          {activeState.message}
        </p>
      ) : null}

      {tab === 'login' ? (
        <form action={loginFormAction} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="text-xs uppercase tracking-[0.12em] text-umber">
              Email Address
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="min-h-[44px] w-full border border-border-warm bg-ivory px-4 text-sm text-charcoal focus:border-burgundy focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="login-password" className="text-xs uppercase tracking-[0.12em] text-umber">
              Password
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="min-h-[44px] w-full border border-border-warm bg-ivory px-4 text-sm text-charcoal focus:border-burgundy focus:outline-none"
            />
          </div>
          <Button type="submit" fullWidth disabled={loginPending || !configured}>
            {loginPending ? 'Signing In...' : 'Sign In'}
          </Button>
        </form>
      ) : null}

      {tab === 'register' ? (
        <form action={regFormAction} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="text-xs uppercase tracking-[0.12em] text-umber">
              Full Name
            </label>
            <input
              id="reg-name"
              name="fullName"
              type="text"
              required
              autoComplete="name"
              className="min-h-[44px] w-full border border-border-warm bg-ivory px-4 text-sm text-charcoal focus:border-burgundy focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="text-xs uppercase tracking-[0.12em] text-umber">
              Email Address
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="min-h-[44px] w-full border border-border-warm bg-ivory px-4 text-sm text-charcoal focus:border-burgundy focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="reg-password" className="text-xs uppercase tracking-[0.12em] text-umber">
              Password (min. 10 characters)
            </label>
            <input
              id="reg-password"
              name="password"
              type="password"
              required
              minLength={10}
              autoComplete="new-password"
              className="min-h-[44px] w-full border border-border-warm bg-ivory px-4 text-sm text-charcoal focus:border-burgundy focus:outline-none"
            />
          </div>
          <label className="flex items-start gap-2.5 text-xs leading-relaxed text-umber cursor-pointer">
            <input
              type="checkbox"
              name="privacyConsent"
              required
              className="mt-0.5 h-4 w-4 shrink-0 accent-burgundy"
            />
            <span>
              I agree to account data processing under the RANGOLI Privacy Notice (DPDP Act
              2023 compliance; final legal policy pending client input).
            </span>
          </label>
          <Button type="submit" fullWidth disabled={regPending || !configured}>
            {regPending ? 'Creating Account...' : 'Create Account'}
          </Button>
        </form>
      ) : null}

      {tab === 'forgot' ? (
        <form action={forgotFormAction} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="forgot-email" className="text-xs uppercase tracking-[0.12em] text-umber">
              Registered Email Address
            </label>
            <input
              id="forgot-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="min-h-[44px] w-full border border-border-warm bg-ivory px-4 text-sm text-charcoal focus:border-burgundy focus:outline-none"
            />
          </div>
          <Button type="submit" fullWidth disabled={forgotPending || !configured}>
            {forgotPending ? 'Sending...' : 'Send Recovery Link'}
          </Button>
        </form>
      ) : null}

      <div className="border-t border-border-subtle pt-4">
        <Badge variant="subtle">Cookie-Based SSR Auth · No localStorage Tokens</Badge>
      </div>
    </div>
  );
}
