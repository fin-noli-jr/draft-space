import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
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

export async function POST(request: NextRequest) {
  const { origin } = new URL(request.url);
  const redirectOrigin = getSafeRedirectOrigin(request, origin);

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data } = await supabase.auth.getClaims();
      if (data?.claims) {
        await supabase.auth.signOut({ scope: 'local' });
      }
    } catch {
      // Proceed to revalidate and redirect cleanly even if sign-out encounters a network issue.
    }
  }

  revalidatePath('/', 'layout');
  return NextResponse.redirect(new URL('/login', redirectOrigin), { status: 302 });
}
