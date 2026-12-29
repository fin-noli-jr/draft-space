import type { Metadata } from 'next';
import { AuthShell, LoginForm } from '@/components/auth';
import { isSupabaseConfigured, sanitizeNextPath } from '@/lib/supabase/env';

export const metadata: Metadata = {
  title: 'Sign In — DraftSpace',
  description: 'Sign in to access your cloud-synced 2D & 3D DraftSpace floor plans.',
};

interface LoginPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const rawNext = typeof params.next === 'string' ? params.next : undefined;
  const rawError = typeof params.error === 'string' ? params.error : undefined;

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to open your DraftSpace Studio and cloud-synced plans."
    >
      <LoginForm
        nextPath={sanitizeNextPath(rawNext, '/studio')}
        initialError={rawError}
        configured={isSupabaseConfigured()}
      />
    </AuthShell>
  );
}
