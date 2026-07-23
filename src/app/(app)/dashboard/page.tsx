'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/layout/app-shell';
import { useSession } from '@/lib/rbac/session-context';
import { hasPermission, PERMISSIONS } from '@/lib/rbac/permissions';

export default function DashboardPage() {
  const session = useSession();

  if (!session) return null;

  const adminLinks = [
    {
      label: 'Users',
      href: '/admin/users',
      enabled: hasPermission(session.permissions, PERMISSIONS.USERS_READ),
    },
    {
      label: 'Roles',
      href: '/admin/roles',
      enabled: hasPermission(session.permissions, PERMISSIONS.ROLES_READ),
    },
    {
      label: 'Permissions',
      href: '/admin/permissions',
      enabled: hasPermission(session.permissions, PERMISSIONS.PERMISSIONS_READ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Overview of your account and available administration tools."
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              <span className="text-muted-foreground">Email:</span> {session.email}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground">Status:</span>
              <Badge variant="outline">{session.status}</Badge>
              <Badge variant={session.emailVerified ? 'default' : 'destructive'}>
                {session.emailVerified ? 'Verified' : 'Unverified'}
              </Badge>
            </div>
            <div>
              <span className="text-muted-foreground">Roles:</span> {session.roles.join(', ')}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Permissions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {session.permissions.length ? (
                session.permissions.map((permission) => (
                  <Badge key={permission} variant="secondary">
                    {permission}
                  </Badge>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No permissions assigned.</p>
              )}
            </div>
          </CardContent>
        </Card>
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Administration</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            {adminLinks.map((link) =>
              link.enabled ? (
                <Link
                  key={link.href}
                  href={link.href}
                  className="rounded-lg border p-4 transition-colors hover:bg-accent"
                >
                  <div className="font-medium">{link.label}</div>
                  <div className="text-sm text-muted-foreground">Open module</div>
                </Link>
              ) : (
                <div key={link.href} className="rounded-lg border p-4 opacity-50">
                  <div className="font-medium">{link.label}</div>
                  <div className="text-sm text-muted-foreground">Insufficient permissions</div>
                </div>
              ),
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
