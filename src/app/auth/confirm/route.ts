import { type EmailOtpType } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured, sanitizeNextPath } from '@/lib/supabase/env';
import { createClient } from '@/lib/supabase/server';

const SAFE_HOSTNAME_RE = /^[a-zA-Z0-9.-]+$/;
const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  'email',
  'signup',
  'recovery',
  'invite',
  'magiclink',
  'email_change',
]);

function getSafeRedirectOrigin(request: NextRequest, fallbackOrigin: string): string {
  if (process.env.NODE_ENV === 'development') {
    return fallbackOrigin;
  }
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  if (forwardedHost && SAFE_HOSTNAME_RE.test(forwardedHost)) {
    return `https://${forwardedHost}`;
  }
  return fallbackOrigin;
}

export async function GET(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url);
  const redirectOrigin = getSafeRedirectOrigin(request, origin);

  const tokenHash = searchParams.get('token_hash');
  const rawType = searchParams.get('type');
  const next = sanitizeNextPath(searchParams.get('next'), '/studio');

  // Always construct clean redirect URLs so token_hash and type are never leaked onward.
  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(new URL('/login?error=auth_not_configured', redirectOrigin));
  }

  if (!tokenHash || !rawType || !ALLOWED_OTP_TYPES.has(rawType as EmailOtpType)) {
    return NextResponse.redirect(new URL('/login?error=verification_failed', redirectOrigin));
  }

  const type = rawType as EmailOtpType;

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });

    if (error) {
      return NextResponse.redirect(new URL('/login?error=verification_failed', redirectOrigin));
    }

    const destination = type === 'recovery' ? '/reset-password' : next;
    return NextResponse.redirect(new URL(destination, redirectOrigin));
  } catch {
    return NextResponse.redirect(new URL('/login?error=verification_failed', redirectOrigin));
  }
}
