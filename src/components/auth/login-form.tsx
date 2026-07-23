'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { AuthLink, AuthShell } from '@/components/auth/auth-shell';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  ApiRequestError,
  friendlyErrorMessage,
  getFieldErrors,
  isAccountLockedError,
} from '@/lib/api/errors';
import { sanitizeNextPath } from '@/lib/auth/next-path';
import { loginSchema, type LoginInput } from '@/lib/validation/auth';

export function LoginForm({ nextPath }: { nextPath?: string | null }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [accountLocked, setAccountLocked] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginInput) {
    setSubmitting(true);
    setAccountLocked(false);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        const body = await response.json();
        throw new ApiRequestError({ statusCode: response.status, ...body });
      }

      toast.success('Signed in successfully');
      router.push(sanitizeNextPath(nextPath));
      router.refresh();
    } catch (error) {
      if (isAccountLockedError(error)) {
        setAccountLocked(true);
      } else if (error instanceof ApiRequestError) {
        const fieldErrors = getFieldErrors(error);
        Object.entries(fieldErrors).forEach(([field, message]) => {
          setError(field as keyof LoginInput, { message });
        });
        toast.error(friendlyErrorMessage(error));
      } else {
        toast.error('Login failed');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Sign in"
      description="Access your account to manage users and roles."
      footer={
        <>
          No account? <AuthLink href="/register">Create one</AuthLink>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        {accountLocked ? (
          <Alert variant="destructive">
            <AlertTitle>Account locked</AlertTitle>
            <AlertDescription>
              Too many failed login attempts.{' '}
              <AuthLink href="/forgot-password">Reset your password</AuthLink> to regain access.
            </AlertDescription>
          </Alert>
        ) : null}
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" {...register('email')} />
          {errors.email ? <p className="text-sm text-destructive">{errors.email.message}</p> : null}
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <AuthLink href="/forgot-password">Forgot password?</AuthLink>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            {...register('password')}
          />
          {errors.password ? (
            <p className="text-sm text-destructive">{errors.password.message}</p>
          ) : null}
        </div>
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </AuthShell>
  );
}
