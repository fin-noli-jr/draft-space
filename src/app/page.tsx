import { LandingPage } from '@/components/landing/LandingPage';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let isAuthenticated = false;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase.auth.getClaims();
      isAuthenticated = !error && typeof data?.claims?.sub === 'string';
    } catch {
      isAuthenticated = false;
    }
  }

  return <LandingPage isAuthenticated={isAuthenticated} />;
}
