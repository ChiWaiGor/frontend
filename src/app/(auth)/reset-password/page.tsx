'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { AuthLink, AuthShell } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiRequestError, getFieldErrors } from '@/lib/api/errors';
import { resetPasswordSchema } from '@/lib/validation/auth';
import { fetchJson } from '@/lib/query/utils';

const resetFormSchema = resetPasswordSchema.extend({
  token: z.string().min(1, 'Token is required'),
});

type ResetFormValues = z.infer<typeof resetFormSchema>;

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ResetFormValues>({
    resolver: zodResolver(resetFormSchema),
    defaultValues: { token: searchParams.get('token') ?? '' },
  });

  async function onSubmit(values: ResetFormValues) {
    setSubmitting(true);
    try {
      await fetchJson('/api/proxy/auth/password-reset/confirm', {
        method: 'POST',
        body: JSON.stringify({ token: values.token, newPassword: values.password }),
      });
      toast.success('Password updated. You can sign in now.');
      router.push('/login');
    } catch (error) {
      if (error instanceof ApiRequestError) {
        const fieldErrors = getFieldErrors(error);
        Object.entries(fieldErrors).forEach(([field, message]) => {
          setError(field as keyof ResetFormValues, { message });
        });
      }
      toast.error(error instanceof Error ? error.message : 'Reset failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Reset password"
      description="Enter the token from your email and choose a new password."
      footer={
        <>
          Back to <AuthLink href="/login">sign in</AuthLink>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-2">
          <Label htmlFor="token">Reset token</Label>
          <Input id="token" {...register('token')} />
          {errors.token ? <p className="text-sm text-destructive">{errors.token.message}</p> : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">New password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            {...register('password')}
          />
          {errors.password ? (
            <p className="text-sm text-destructive">{errors.password.message}</p>
          ) : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            {...register('confirmPassword')}
          />
          {errors.confirmPassword ? (
            <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>
          ) : null}
        </div>
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? 'Updating…' : 'Update password'}
        </Button>
      </form>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={<div className="p-6 text-center text-sm text-muted-foreground">Loading…</div>}
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
