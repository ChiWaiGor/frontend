'use client';

import { AlertCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useSession } from '@/lib/rbac/session-context';
import { fetchJson } from '@/lib/query/utils';

export function EmailVerificationBanner() {
  const session = useSession();
  const router = useRouter();

  if (!session || session.emailVerified) return null;

  async function resendVerification() {
    try {
      await fetchJson('/api/proxy/auth/email-verification/request', { method: 'POST' });
      toast.success('Verification email sent');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to send verification email');
    }
  }

  return (
    <Alert variant="destructive" className="rounded-none border-x-0 border-t-0">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Verify your email</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center gap-3">
        <span>
          Most features require a verified email address. Check your inbox or request a new link.
        </span>
        <Button size="sm" variant="outline" onClick={resendVerification}>
          Resend email
        </Button>
        <Button size="sm" variant="ghost" onClick={() => router.push('/verify-email')}>
          Enter token
        </Button>
      </AlertDescription>
    </Alert>
  );
}
