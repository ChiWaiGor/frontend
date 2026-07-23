import { redirect } from 'next/navigation';
import { EmailVerificationBanner } from '@/components/layout/email-verification-banner';
import { AppShell } from '@/components/layout/app-shell';
import { QueryProvider } from '@/lib/query/provider';
import { SessionProvider } from '@/lib/rbac/session-context';
import { getSession } from '@/lib/auth/session';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  return (
    <QueryProvider>
      <SessionProvider session={session}>
        <EmailVerificationBanner />
        <AppShell>{children}</AppShell>
      </SessionProvider>
    </QueryProvider>
  );
}
