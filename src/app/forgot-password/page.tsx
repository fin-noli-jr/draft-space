import type { Metadata } from 'next';
import { AuthShell, ForgotPasswordForm } from '@/components/auth';
import { isSupabaseConfigured } from '@/lib/supabase/env';

export const metadata: Metadata = {
  title: 'Reset Password — DraftSpace',
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your email address and we'll send you a secure reset link."
    >
      <ForgotPasswordForm configured={isSupabaseConfigured()} />
    </AuthShell>
  );
}
