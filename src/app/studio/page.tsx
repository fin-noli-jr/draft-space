import { redirect } from 'next/navigation';
import { StudioClientLoader } from '@/components/studio/StudioClientLoader';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { createClient } from '@/lib/supabase/server';
import type { CloudProjectUser } from '@/services/cloudStorage';

export const dynamic = 'force-dynamic';

export default async function StudioPage() {
  if (!isSupabaseConfigured()) {
    redirect('/login?error=auth_not_configured&next=%2Fstudio');
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims as Record<string, unknown> | undefined;
  const sub = typeof claims?.sub === 'string' ? claims.sub : null;

  if (error || !sub) {
    redirect('/login?next=%2Fstudio');
  }

  const metadata =
    claims?.user_metadata && typeof claims.user_metadata === 'object'
      ? (claims.user_metadata as Record<string, unknown>)
      : {};

  // Display-only profile attributes; authorization strictly uses verified `sub` + Postgres RLS.
  const fullName =
    typeof metadata.full_name === 'string'
      ? metadata.full_name
      : typeof metadata.name === 'string'
        ? metadata.name
        : null;

  const avatarUrl =
    typeof metadata.avatar_url === 'string'
      ? metadata.avatar_url
      : typeof metadata.picture === 'string'
        ? metadata.picture
        : null;

  const user: CloudProjectUser = {
    id: sub,
    email: typeof claims?.email === 'string' ? claims.email : null,
    fullName,
    avatarUrl,
  };

  return <StudioClientLoader user={user} />;
}
