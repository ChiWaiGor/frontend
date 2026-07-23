'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { AuthLink, AuthShell } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiRequestError, getFieldErrors } from '@/lib/api/errors';
import { forgotPasswordSchema } from '@/lib/validation/auth';
import { fetchJson } from '@/lib/query/utils';

type ForgotPasswordInput = { email: string };

export default function ForgotPasswordPage() {
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema) });

  async function onSubmit(values: ForgotPasswordInput) {
    setSubmitting(true);
    try {
      await fetchJson('/api/proxy/auth/password-reset/request', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      setSent(true);
      toast.success('If the email exists, a reset link was sent.');
    } catch (error) {
      if (error instanceof ApiRequestError) {
        const fieldErrors = getFieldErrors(error);
        Object.entries(fieldErrors).forEach(([field, message]) => {
          setError(field as keyof ForgotPasswordInput, { message });
        });
      }
      toast.error(error instanceof Error ? error.message : 'Request failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Forgot password"
      description="Enter your email and we will send reset instructions if the account exists."
      footer={
        <>
          Back to <AuthLink href="/login">sign in</AuthLink>
        </>
      }
    >
      {sent ? (
        <p className="text-sm text-muted-foreground">
          Check your inbox for a password reset link. You can also paste the token on the reset
          page.
        </p>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" {...register('email')} />
            {errors.email ? (
              <p className="text-sm text-destructive">{errors.email.message}</p>
            ) : null}
          </div>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Sending…' : 'Send reset link'}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
