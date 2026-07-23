'use client';

import { useSearchParams } from 'next/navigation';
import { LoginForm } from '@/components/auth/login-form';

export function LoginNextPath() {
  const searchParams = useSearchParams();
  return <LoginForm nextPath={searchParams.get('next')} />;
}
