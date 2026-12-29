import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured, sanitizeNextPath } from '@/lib/supabase/env';
import { createClient } from '@/lib/supabase/server';

const SAFE_HOSTNAME_RE = /^[a-zA-Z0-9.-]+$/;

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
  const code = searchParams.get('code');
  const next = sanitizeNextPath(searchParams.get('next'), '/studio');

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(new URL('/login?error=auth_not_configured', redirectOrigin));
  }

  if (!code) {
    return NextResponse.redirect(new URL('/login?error=oauth_callback_failed', redirectOrigin));
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      return NextResponse.redirect(new URL('/login?error=oauth_callback_failed', redirectOrigin));
    }

    return NextResponse.redirect(new URL(next, redirectOrigin));
  } catch {
    return NextResponse.redirect(new URL('/login?error=oauth_callback_failed', redirectOrigin));
  }
}
