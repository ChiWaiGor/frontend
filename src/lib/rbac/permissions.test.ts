import { describe, expect, it } from 'vitest';
import { hasPermission, PERMISSIONS } from '@/lib/rbac/permissions';

describe('hasPermission', () => {
  it('returns true when all required permissions are present', () => {
    const permissions = [PERMISSIONS.USERS_READ, PERMISSIONS.USERS_WRITE];
    expect(hasPermission(permissions, PERMISSIONS.USERS_READ)).toBe(true);
    expect(
      hasPermission(permissions, [PERMISSIONS.USERS_READ, PERMISSIONS.USERS_WRITE], 'all'),
    ).toBe(true);
  });

  it('returns false when permissions are missing', () => {
    expect(hasPermission(['users:read'], PERMISSIONS.USERS_DELETE)).toBe(false);
    expect(
      hasPermission(['users:read'], [PERMISSIONS.USERS_READ, PERMISSIONS.USERS_DELETE], 'all'),
    ).toBe(false);
  });

  it('supports any mode', () => {
    expect(
      hasPermission(['users:read'], [PERMISSIONS.USERS_READ, PERMISSIONS.USERS_DELETE], 'any'),
    ).toBe(true);
  });
});
