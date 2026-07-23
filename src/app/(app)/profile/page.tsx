'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/app-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ApiRequestError, getFieldErrors } from '@/lib/api/errors';
import { useMe, useRevokeAllSessions, useRevokeSession, useSessions } from '@/lib/query/hooks';
import { useSession } from '@/lib/rbac/session-context';
import { changePasswordSchema } from '@/lib/validation/auth';
import type { z } from 'zod';

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export default function ProfilePage() {
  const router = useRouter();
  const session = useSession();
  const { data: me, refetch: refetchMe } = useMe();
  const profile = me ?? session;
  const emailVerified = Boolean(profile?.emailVerified);

  const { data: sessionsData, isLoading: sessionsLoading } = useSessions(emailVerified);
  const revokeSession = useRevokeSession();
  const revokeAll = useRevokeAllSessions();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordValues>({ resolver: zodResolver(changePasswordSchema) });

  async function onChangePassword(values: ChangePasswordValues) {
    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        }),
      });

      if (!response.ok) {
        const body = await response.json();
        throw new ApiRequestError({ statusCode: response.status, ...body });
      }

      toast.success('Password updated. Sign in with your new password.');
      reset();
      router.push('/login');
      router.refresh();
    } catch (error) {
      if (error instanceof ApiRequestError) {
        const fieldErrors = getFieldErrors(error);
        Object.entries(fieldErrors).forEach(([field, message]) => {
          setError(field as keyof ChangePasswordValues, { message });
        });
      }
      toast.error(error instanceof Error ? error.message : 'Password change failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        description="Manage your account, password, and active sessions."
      />

      <Card>
        <CardHeader>
          <CardTitle>Account details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div>Email: {profile?.email}</div>
          <div className="flex flex-wrap gap-2">
            Status: <Badge variant="outline">{profile?.status}</Badge>
            <Badge variant={profile?.emailVerified ? 'default' : 'destructive'}>
              {profile?.emailVerified ? 'Verified' : 'Unverified'}
            </Badge>
          </div>
          <div>Roles: {profile?.roles.join(', ')}</div>
          <Button variant="outline" size="sm" onClick={() => refetchMe()}>
            Refresh profile
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Change password</CardTitle>
        </CardHeader>
        <CardContent>
          {!emailVerified ? (
            <p className="text-sm text-muted-foreground">
              Verify your email before changing your password.
            </p>
          ) : (
            <form className="grid max-w-md gap-4" onSubmit={handleSubmit(onChangePassword)}>
              <div className="space-y-2">
                <Label htmlFor="currentPassword">Current password</Label>
                <Input id="currentPassword" type="password" {...register('currentPassword')} />
                {errors.currentPassword ? (
                  <p className="text-sm text-destructive">{errors.currentPassword.message}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="newPassword">New password</Label>
                <Input id="newPassword" type="password" {...register('newPassword')} />
                {errors.newPassword ? (
                  <p className="text-sm text-destructive">{errors.newPassword.message}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm new password</Label>
                <Input id="confirmPassword" type="password" {...register('confirmPassword')} />
                {errors.confirmPassword ? (
                  <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>
                ) : null}
              </div>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Updating…' : 'Update password'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Active sessions</CardTitle>
          {emailVerified ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => revokeAll.mutate(true)}
              disabled={revokeAll.isPending}
            >
              Revoke other sessions
            </Button>
          ) : null}
        </CardHeader>
        <CardContent>
          {!emailVerified ? (
            <p className="text-sm text-muted-foreground">
              Verify your email to view and manage active sessions.
            </p>
          ) : sessionsLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-10 w-full" />
              ))}
            </div>
          ) : !sessionsData?.sessions.length ? (
            <p className="text-sm text-muted-foreground">No active sessions.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Session</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessionsData.sessions.map((sessionItem) => (
                  <TableRow key={sessionItem.id}>
                    <TableCell>
                      {sessionItem.isCurrent ? (
                        <Badge>Current</Badge>
                      ) : (
                        <span className="font-mono text-xs">{sessionItem.id.slice(0, 8)}…</span>
                      )}
                    </TableCell>
                    <TableCell>{new Date(sessionItem.createdAt).toLocaleString()}</TableCell>
                    <TableCell>{new Date(sessionItem.expiresAt).toLocaleString()}</TableCell>
                    <TableCell className="text-right">
                      {!sessionItem.isCurrent ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => revokeSession.mutate(sessionItem.id)}
                          disabled={revokeSession.isPending}
                        >
                          Revoke
                        </Button>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
