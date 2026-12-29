'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, Info, Loader2, Mail } from 'lucide-react';
import {
  resendVerificationEmail,
  signupWithEmail,
  type AuthActionState,
} from '@/app/login/actions';
import { GoogleAuthButton } from './GoogleAuthButton';
import { capturePendingShareHash } from './PendingShareHashCapture';

interface SignupFormProps {
  nextPath: string;
  configured: boolean;
}

const INITIAL_STATE: AuthActionState = {};

export function SignupForm({ nextPath, configured }: SignupFormProps) {
  const [state, formAction, pending] = useActionState(signupWithEmail, INITIAL_STATE);
  const [resendState, resendAction, resending] = useActionState(
    resendVerificationEmail,
    INITIAL_STATE,
  );
  const [oauthError, setOauthError] = useState<string | null>(null);

  if (state.requiresVerification && state.email) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
            <Mail className="h-4 w-4 text-emerald-600" />
            Check your inbox to verify your email
          </div>
          <p className="text-xs text-emerald-800 leading-relaxed">
            We sent a confirmation link to <strong>{state.email}</strong>. Click it to activate your
            DraftSpace account and open the studio.
          </p>
        </div>

        {resendState.message && (
          <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600 mt-0.5" />
            <span>{resendState.message}</span>
          </div>
        )}

        {resendState.error && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
            <span>{resendState.error}</span>
          </div>
        )}

        <form action={resendAction} className="space-y-2">
          <input type="hidden" name="email" value={state.email} />
          <input type="hidden" name="next" value={nextPath} />
          <button
            type="submit"
            disabled={resending}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {resending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Resend Verification Email
          </button>
        </form>

        <p className="text-center text-xs text-slate-600">
          Already verified?{' '}
          <Link href="/login" className="font-semibold text-blue-600 hover:text-blue-700">
            Sign in
          </Link>
        </p>
      </div>
    );
  }

  const bannerError = oauthError ?? state.error;

  return (
    <div className="space-y-5">
      {!configured && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <Info className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <strong>Setup required:</strong> Configure Supabase environment variables first. See{' '}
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
        label="Sign up with Google"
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
          <span className="text-xs font-medium text-slate-700">Full name</span>
          <input
            type="text"
            name="fullName"
            autoComplete="name"
            required
            maxLength={100}
            disabled={!configured || pending}
            placeholder="Alex Rivera"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
          />
        </label>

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
          <span className="text-xs font-medium text-slate-700">Password</span>
          <input
            type="password"
            name="password"
            autoComplete="new-password"
            required
            minLength={8}
            disabled={!configured || pending}
            placeholder="At least 8 characters"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
          />
        </label>

        <button
          type="submit"
          disabled={!configured || pending}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          Create Free Account
        </button>
      </form>

      <p className="text-center text-xs text-slate-600">
        Already have an account?{' '}
        <Link
          href={nextPath !== '/studio' ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'}
          className="font-semibold text-blue-600 hover:text-blue-700"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
