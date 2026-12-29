import type { Metadata } from 'next';
import { AuthShell, ResetPasswordForm } from '@/components/auth';
import { isSupabaseConfigured } from '@/lib/supabase/env';

export const metadata: Metadata = {
  title: 'Set New Password — DraftSpace',
};

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Set a new password"
      subtitle="Choose a strong password (at least 8 characters) for your DraftSpace account."
    >
      <ResetPasswordForm configured={isSupabaseConfigured()} />
    </AuthShell>
  );
}
