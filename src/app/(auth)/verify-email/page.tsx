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
import { fetchJson } from '@/lib/query/utils';

const verifySchema = z.object({
  token: z.string().min(1, 'Verification token is required'),
});

type VerifyFormValues = z.infer<typeof verifySchema>;

function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<VerifyFormValues>({
    resolver: zodResolver(verifySchema),
    defaultValues: { token: searchParams.get('token') ?? '' },
  });

  async function onSubmit(values: VerifyFormValues) {
    setSubmitting(true);
    try {
      await fetchJson('/api/proxy/auth/email-verification/confirm', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      toast.success('Email verified. Sign in to continue.');
      router.push('/login');
      router.refresh();
    } catch (error) {
      if (error instanceof ApiRequestError) {
        const fieldErrors = getFieldErrors(error);
        Object.entries(fieldErrors).forEach(([field, message]) => {
          setError(field as keyof VerifyFormValues, { message });
        });
      }
      toast.error(error instanceof Error ? error.message : 'Verification failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Verify email"
      description="Confirm the token from your verification email, then sign in."
      footer={
        <>
          Ready to continue? <AuthLink href="/login">Sign in</AuthLink>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-2">
          <Label htmlFor="token">Verification token</Label>
          <Input id="token" {...register('token')} />
          {errors.token ? <p className="text-sm text-destructive">{errors.token.message}</p> : null}
        </div>
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? 'Verifying…' : 'Verify email'}
        </Button>
      </form>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={<div className="p-6 text-center text-sm text-muted-foreground">Loading…</div>}
    >
      <VerifyEmailForm />
    </Suspense>
  );
}
