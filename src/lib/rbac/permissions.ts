export const PERMISSIONS = {
  USERS_READ: 'users:read',
  USERS_WRITE: 'users:write',
  USERS_DELETE: 'users:delete',
  ROLES_READ: 'roles:read',
  ROLES_MANAGE: 'roles:manage',
  PERMISSIONS_READ: 'permissions:read',
  PERMISSIONS_MANAGE: 'permissions:manage',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export function hasPermission(
  permissions: string[] | undefined,
  required: Permission | Permission[],
  mode: 'all' | 'any' = 'all',
): boolean {
  if (!permissions?.length) return false;
  const requiredList = Array.isArray(required) ? required : [required];
  if (mode === 'any') {
    return requiredList.some((p) => permissions.includes(p));
  }
  return requiredList.every((p) => permissions.includes(p));
}

export function hasRole(roles: string[] | undefined, role: string): boolean {
  return roles?.includes(role) ?? false;
}
