'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { AuthMe } from '@/lib/api/types';
import { hasPermission, type Permission } from '@/lib/rbac/permissions';

const SessionContext = createContext<AuthMe | null>(null);

export function SessionProvider({
  session,
  children,
}: {
  session: AuthMe | null;
  children: ReactNode;
}) {
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useSession(): AuthMe | null {
  return useContext(SessionContext);
}

export function usePermissions(): string[] {
  return useSession()?.permissions ?? [];
}

export function Can({
  permission,
  mode = 'all',
  fallback = null,
  children,
}: {
  permission: Permission | Permission[];
  mode?: 'all' | 'any';
  fallback?: ReactNode;
  children: ReactNode;
}) {
  const permissions = usePermissions();
  if (!hasPermission(permissions, permission, mode)) {
    return <>{fallback}</>;
  }
  return <>{children}</>;
}
