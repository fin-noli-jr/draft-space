export interface SupabaseEnv {
  url: string;
  key: string;
}

const MAX_NEXT_PATH_LENGTH = 512;
const CONTROL_CHAR_REGEX = /[\u0000-\u001f\u007f]/;

function isValidSupabaseUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:') {
      return Boolean(parsed.hostname);
    }
    if (parsed.protocol === 'http:') {
      return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Read and validate public Supabase environment configuration.
 * Returns `null` when required variables are missing or malformed so callers can fail closed.
 */
export function getSupabaseEnv(): SupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  if (!url || !key) return null;
  if (!isValidSupabaseUrl(url)) return null;

  return { url, key };
}

/** True when valid Supabase URL and publishable/anon key are configured. */
export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv() !== null;
}

/**
 * Strictly validate an internal redirect target to prevent Open Redirect attacks.
 * Allows only relative paths starting with a single `/` and no backslashes, schemes,
 * control characters, or newlines.
 */
export function sanitizeNextPath(
  raw: string | null | undefined,
  fallback = '/studio',
): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();

  if (!trimmed) return fallback;
  if (trimmed.length > MAX_NEXT_PATH_LENGTH) return fallback;
  if (!trimmed.startsWith('/')) return fallback;
  if (trimmed.startsWith('//')) return fallback;
  if (trimmed.includes('\\')) return fallback;
  if (trimmed.includes(':')) return fallback;
  if (CONTROL_CHAR_REGEX.test(trimmed)) return fallback;

  return trimmed;
}
