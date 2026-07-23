import { describe, expect, it } from 'vitest';
import { isPublicApiPath } from '@/lib/api/public-paths';

describe('isPublicApiPath', () => {
  it('matches public auth endpoints', () => {
    expect(isPublicApiPath('auth/login')).toBe(true);
    expect(isPublicApiPath('/auth/password-reset/request')).toBe(true);
    expect(isPublicApiPath('auth/me')).toBe(false);
  });
});
