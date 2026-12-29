'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Info, Loader2 } from 'lucide-react';
import { loginWithEmail, type AuthActionState } from '@/app/login/actions';
import { GoogleAuthButton } from './GoogleAuthButton';
import { capturePendingShareHash } from './PendingShareHashCapture';

const ERROR_MESSAGES: Record<string, string> = {
  auth_not_configured:
    'Supabase Auth is not configured yet. Add your project URL & publishable key in .env.local (see docs/SUPABASE_AUTH_SETUP.md).',
  oauth_callback_failed:
    'Google sign-in could not be completed. Please try again or sign in with email.',
  verification_failed:
    'That verification or reset link is invalid or has expired. Please request a fresh one.',
  invalid_credentials: 'Incorrect email or password. Please try again.',
};

interface LoginFormProps {
  nextPath: string;
  initialError?: string;
  configured: boolean;
}

const INITIAL_STATE: AuthActionState = {};

export function LoginForm({ nextPath, initialError, configured }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(loginWithEmail, INITIAL_STATE);
  const [oauthError, setOauthError] = useState<string | null>(null);

  const bannerError =
    oauthError ??
    state.error ??
    (initialError ? (ERROR_MESSAGES[initialError] ?? 'Authentication failed. Please try again.') : null);

  return (
    <div className="space-y-5">
      {!configured && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <Info className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <strong>Setup required:</strong> Add <code className="font-mono text-[11px]">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
            <code className="font-mono text-[11px]">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> to{' '}
            <code className="font-mono text-[11px]">.env.local</code>. See{' '}
            <code className="font-mono text-[11px]">docs/SUPABASE_AUTH_SETUP.md</code>.
          </div>
        </div>
      )}

      {bannerError && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
          <span>{bannerError}</span>
        </div>
      )}

      <GoogleAuthButton
        nextPath={nextPath}
        configured={configured}
        onError={(msg) => setOauthError(msg)}
      />

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-slate-200" />
        </div>
        <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
          <span className="bg-white px-2 text-slate-400">Or with email</span>
        </div>
      </div>

      <form
        action={formAction}
        onSubmit={() => {
          capturePendingShareHash();
          setOauthError(null);
        }}
        className="space-y-4"
      >
        <input type="hidden" name="next" value={nextPath} />

        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Email address</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            disabled={!configured || pending}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">Password</span>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              Forgot password?
            </Link>
          </div>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            disabled={!configured || pending}
            placeholder="Enter your password"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
          />
        </label>

        <button
          type="submit"
          disabled={!configured || pending}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          Sign In
        </button>
      </form>

      <p className="text-center text-xs text-slate-600">
        New to DraftSpace?{' '}
        <Link
          href={nextPath !== '/studio' ? `/signup?next=${encodeURIComponent(nextPath)}` : '/signup'}
          className="font-semibold text-blue-600 hover:text-blue-700"
        >
          Create a free account
        </Link>
      </p>
    </div>
  );
}
