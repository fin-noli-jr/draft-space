import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it } from 'vitest';
import { getSupabaseEnv, isSupabaseConfigured, sanitizeNextPath } from '@/lib/supabase/env';
import { updateSession } from '@/lib/supabase/proxy';

const ORIGINAL_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ORIGINAL_PUB_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const ORIGINAL_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function restoreEnv(): void {
  if (ORIGINAL_URL === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  else process.env.NEXT_PUBLIC_SUPABASE_URL = ORIGINAL_URL;

  if (ORIGINAL_PUB_KEY === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = ORIGINAL_PUB_KEY;

  if (ORIGINAL_ANON_KEY === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = ORIGINAL_ANON_KEY;
}

afterEach(() => {
  restoreEnv();
});

describe('Supabase env & Open Redirect defense', () => {
  it('allows safe relative studio paths and rejects open-redirect payloads', () => {
    expect(sanitizeNextPath('/studio')).toBe('/studio');
    expect(sanitizeNextPath('/studio?template=bungalow-1story')).toBe(
      '/studio?template=bungalow-1story',
    );
    expect(sanitizeNextPath('  /studio/abc  ')).toBe('/studio/abc');

    expect(sanitizeNextPath('//evil.com')).toBe('/studio');
    expect(sanitizeNextPath('https://evil.com/studio')).toBe('/studio');
    expect(sanitizeNextPath('http://evil.com')).toBe('/studio');
    expect(sanitizeNextPath('/\\evil.com')).toBe('/studio');
    expect(sanitizeNextPath('javascript:alert(1)')).toBe('/studio');
    expect(sanitizeNextPath('/studio\r\nSet-Cookie: a=b')).toBe('/studio');
    expect(sanitizeNextPath('/studio\n')).toBe('/studio');
    expect(sanitizeNextPath('')).toBe('/studio');
    expect(sanitizeNextPath(null)).toBe('/studio');
    expect(sanitizeNextPath(undefined)).toBe('/studio');
    expect(sanitizeNextPath(`/${'a'.repeat(520)}`)).toBe('/studio');
  });

  it('validates Supabase URL protocol safely', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://abc123.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
    expect(isSupabaseConfigured()).toBe(true);
    expect(getSupabaseEnv()).toEqual({
      url: 'https://abc123.supabase.co',
      key: 'sb_publishable_test',
    });

    process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://localhost:54321';
    expect(isSupabaseConfigured()).toBe(true);

    process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://evil.example.com';
    expect(isSupabaseConfigured()).toBe(false);

    process.env.NEXT_PUBLIC_SUPABASE_URL = 'javascript:alert(1)';
    expect(isSupabaseConfigured()).toBe(false);
  });
});

describe('updateSession fail-closed route gate', () => {
  it('redirects /studio requests to /login with error when Supabase env is unset', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    const req = new NextRequest('http://localhost:3000/studio?template=x');
    const res = await updateSession(req);

    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(
      'http://localhost:3000/login?error=auth_not_configured&next=%2Fstudio%3Ftemplate%3Dx',
    );
  });

  it('allows public routes / and /login cleanly when Supabase env is unset', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    const homeRes = await updateSession(new NextRequest('http://localhost:3000/'));
    expect(homeRes.status).toBe(200);
    expect(homeRes.headers.get('location')).toBeNull();

    const loginRes = await updateSession(new NextRequest('http://localhost:3000/login'));
    expect(loginRes.status).toBe(200);
    expect(loginRes.headers.get('location')).toBeNull();
  });
});

describe('next.config.mjs dynamic CSP allowlisting', () => {
  it('includes the exact configured Supabase origin in connect-src and Google avatars in img-src', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://abc123.supabase.co';
    const configUrl = `${pathToFileURL(path.resolve(process.cwd(), 'next.config.mjs')).href}?t=${Date.now()}`;
    const mod = (await import(configUrl)) as {
      default: {
        poweredByHeader?: boolean;
        headers: () => Promise<Array<{ source: string; headers: Array<{ key: string; value: string }> }>>;
      };
    };

    expect(mod.default.poweredByHeader).toBe(false);
    const rules = await mod.default.headers();
    const allHeaders = rules.flatMap((r) => r.headers);
    const csp = allHeaders.find((h) => h.key === 'Content-Security-Policy')?.value ?? '';

    expect(csp).toContain("connect-src 'self' https://abc123.supabase.co");
    expect(csp).not.toContain('*.supabase.co');
    expect(csp).toContain("img-src 'self' data: blob: https://lh3.googleusercontent.com");
  });
});

describe('Supabase SQL migration static RLS security audit', () => {
  const migrationPath = path.resolve(
    process.cwd(),
    'supabase/migrations/20261229000000_draftspace_auth_and_projects.sql',
  );

  it('enforces RLS, scoped auth.uid(), size cap, and private trigger hardening', () => {
    const sql = fs.readFileSync(migrationPath, 'utf8').toLowerCase();

    expect(sql).toMatch(/alter\s+table\s+public\.profiles\s+enable\s+row\s+level\s+security/);
    expect(sql).toMatch(/alter\s+table\s+public\.projects\s+enable\s+row\s+level\s+security/);
    expect(sql).not.toContain('auth.role()');
    expect(sql).not.toContain('user_metadata');
    expect(sql).toContain('(select auth.uid())');
    expect(sql).toMatch(/for\s+update[\s\S]*?using[\s\S]*?with\s+check/);
    expect(sql).toContain('pg_column_size(document) <= 2097152');
    expect(sql).toMatch(/revoke\s+execute\s+on\s+function\s+private\.handle_new_user/);
  });
});
