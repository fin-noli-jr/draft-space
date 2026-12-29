import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseEnv, sanitizeNextPath } from './env';

function isProtectedStudioPath(pathname: string): boolean {
  return pathname === '/studio' || pathname.startsWith('/studio/');
}

function isAuthEntryPath(pathname: string): boolean {
  return pathname === '/login' || pathname === '/signup';
}

function copyCookiesToRedirect(source: NextResponse, target: NextResponse): NextResponse {
  for (const cookie of source.cookies.getAll()) {
    target.cookies.set(cookie);
  }
  return target;
}

/**
 * Refresh Supabase auth session cookies via verified `getClaims()` and enforce
 * fail-closed server-side gating on `/studio`.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;
  const fullTarget = `${pathname}${search}`;
  const env = getSupabaseEnv();

  // Fail closed when Supabase env vars are missing or malformed.
  if (!env) {
    if (isProtectedStudioPath(pathname)) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      loginUrl.search = '';
      loginUrl.searchParams.set('error', 'auth_not_configured');
      loginUrl.searchParams.set('next', fullTarget);
      return NextResponse.redirect(loginUrl, 307);
    }
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        supabaseResponse = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          supabaseResponse.cookies.set(name, value, options);
        }
        if (headers) {
          for (const [key, value] of Object.entries(headers)) {
            supabaseResponse.headers.set(key, value);
          }
        }
      },
    },
  });

  // Always verify session using getClaims() rather than unverified getSession().
  const { data } = await supabase.auth.getClaims();
  const hasClaims = Boolean(data?.claims);

  if (!hasClaims && isProtectedStudioPath(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.search = '';
    loginUrl.searchParams.set('next', fullTarget);
    return copyCookiesToRedirect(supabaseResponse, NextResponse.redirect(loginUrl, 307));
  }

  if (hasClaims && isAuthEntryPath(pathname)) {
    const nextPath = sanitizeNextPath(request.nextUrl.searchParams.get('next'), '/studio');
    const redirectUrl = new URL(nextPath, request.url);
    return copyCookiesToRedirect(supabaseResponse, NextResponse.redirect(redirectUrl, 307));
  }

  return supabaseResponse;
}
