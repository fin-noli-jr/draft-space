'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { isSupabaseConfigured, sanitizeNextPath } from '@/lib/supabase/env';
import { createClient } from '@/lib/supabase/server';

export interface AuthActionState {
  error?: string;
  message?: string;
  requiresVerification?: boolean;
  email?: string;
}

const EmailSchema = z.string().trim().email('Please enter a valid email address.').max(254);
const PasswordSchema = z.string().min(8, 'Password must be at least 8 characters.').max(128);
const FullNameSchema = z.string().trim().min(1, 'Please enter your name.').max(100);

async function getSiteOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      // fall through to request header
    }
  }
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  if (/^[a-zA-Z0-9.:-]+$/.test(host)) {
    return `${proto === 'http' ? 'http' : 'https'}://${host}`;
  }
  return 'http://localhost:3000';
}

export async function loginWithEmail(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        'Supabase Auth is not configured yet. Follow docs/SUPABASE_AUTH_SETUP.md to enable sign-in.',
    };
  }

  const emailParsed = EmailSchema.safeParse(formData.get('email'));
  if (!emailParsed.success) {
    return { error: emailParsed.error.issues[0]?.message ?? 'Invalid email address.' };
  }

  const passwordRaw = formData.get('password');
  if (typeof passwordRaw !== 'string' || passwordRaw.length === 0) {
    return { error: 'Please enter your password.' };
  }

  const nextPath = sanitizeNextPath(
    typeof formData.get('next') === 'string' ? (formData.get('next') as string) : '/studio',
    '/studio',
  );

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: emailParsed.data,
      password: passwordRaw,
    });
    if (error) {
      return { error: 'Incorrect email or password. Please verify your email or try again.' };
    }
  } catch {
    return { error: 'Unable to sign in right now. Please try again.' };
  }

  redirect(nextPath);
}

export async function signupWithEmail(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        'Supabase Auth is not configured yet. Follow docs/SUPABASE_AUTH_SETUP.md to enable sign-up.',
    };
  }

  const fullNameParsed = FullNameSchema.safeParse(formData.get('fullName'));
  if (!fullNameParsed.success) {
    return { error: fullNameParsed.error.issues[0]?.message ?? 'Please enter your name.' };
  }

  const emailParsed = EmailSchema.safeParse(formData.get('email'));
  if (!emailParsed.success) {
    return { error: emailParsed.error.issues[0]?.message ?? 'Invalid email address.' };
  }

  const passwordParsed = PasswordSchema.safeParse(formData.get('password'));
  if (!passwordParsed.success) {
    return { error: passwordParsed.error.issues[0]?.message ?? 'Invalid password.' };
  }

  const nextPath = sanitizeNextPath(
    typeof formData.get('next') === 'string' ? (formData.get('next') as string) : '/studio',
    '/studio',
  );

  let hasSession = false;
  try {
    const origin = await getSiteOrigin();
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email: emailParsed.data,
      password: passwordParsed.data,
      options: {
        data: {
          full_name: fullNameParsed.data,
        },
        emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
      },
    });
    if (error) {
      return { error: error.message || 'Could not create your account. Please try again.' };
    }
    hasSession = Boolean(data.session);
  } catch {
    return { error: 'Unable to create account right now. Please try again.' };
  }

  if (hasSession) {
    redirect(nextPath);
  }

  return {
    requiresVerification: true,
    email: emailParsed.data,
  };
}

export async function resendVerificationEmail(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return { error: 'Supabase Auth is not configured yet.' };
  }

  const emailParsed = EmailSchema.safeParse(formData.get('email'));
  if (!emailParsed.success) {
    return { error: 'Invalid email address.' };
  }

  const nextPath = sanitizeNextPath(
    typeof formData.get('next') === 'string' ? (formData.get('next') as string) : '/studio',
    '/studio',
  );

  try {
    const origin = await getSiteOrigin();
    const supabase = await createClient();
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: emailParsed.data,
      options: {
        emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
      },
    });
    if (error) {
      return { error: 'Could not resend right now. Please wait a moment and try again.' };
    }
    return { message: 'Verification email sent. Please check your inbox and spam folder.' };
  } catch {
    return { error: 'Could not resend verification email right now.' };
  }
}

export async function requestPasswordReset(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return { error: 'Supabase Auth is not configured yet.' };
  }

  const emailParsed = EmailSchema.safeParse(formData.get('email'));
  if (!emailParsed.success) {
    return { error: emailParsed.error.issues[0]?.message ?? 'Invalid email address.' };
  }

  try {
    const origin = await getSiteOrigin();
    const supabase = await createClient();
    await supabase.auth.resetPasswordForEmail(emailParsed.data, {
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    });
  } catch {
    // Intentionally return non-enumerating success response below
  }

  return {
    message: 'If an account exists for that email, we sent a reset link.',
  };
}
