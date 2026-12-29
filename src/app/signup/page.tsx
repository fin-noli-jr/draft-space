import type { Metadata } from 'next';
import { AuthShell, SignupForm } from '@/components/auth';
import { isSupabaseConfigured, sanitizeNextPath } from '@/lib/supabase/env';

export const metadata: Metadata = {
  title: 'Create Account — DraftSpace',
  description: 'Create your free DraftSpace account to save and sync house plans in the cloud.',
};

interface SignupPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams;
  const rawNext = typeof params.next === 'string' ? params.next : undefined;

  return (
    <AuthShell
      title="Create your free account"
      subtitle="Save multi-story house plans and open rooftop decks securely in the cloud."
    >
      <SignupForm
        nextPath={sanitizeNextPath(rawNext, '/studio')}
        configured={isSupabaseConfigured()}
      />
    </AuthShell>
  );
}
