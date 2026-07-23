import { Suspense } from 'react';
import { LoginNextPath } from '@/components/auth/login-next-path';

export default function LoginPage() {
  return (
    <Suspense
      fallback={<div className="p-6 text-center text-sm text-muted-foreground">Loading…</div>}
    >
      <LoginNextPath />
    </Suspense>
  );
}
