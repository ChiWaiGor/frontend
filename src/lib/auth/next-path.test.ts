import { describe, expect, it } from 'vitest';
import { sanitizeNextPath } from '@/lib/auth/next-path';

describe('sanitizeNextPath', () => {
  it('allows same-app relative paths', () => {
    expect(sanitizeNextPath('/admin/users')).toBe('/admin/users');
    expect(sanitizeNextPath('/profile?tab=sessions')).toBe('/profile?tab=sessions');
  });

  it('falls back for empty values', () => {
    expect(sanitizeNextPath(null)).toBe('/dashboard');
    expect(sanitizeNextPath(undefined)).toBe('/dashboard');
    expect(sanitizeNextPath('')).toBe('/dashboard');
  });

  it('rejects absolute URLs', () => {
    expect(sanitizeNextPath('https://evil.com')).toBe('/dashboard');
    expect(sanitizeNextPath('http://evil.com/phish')).toBe('/dashboard');
    expect(sanitizeNextPath('javascript:alert(1)')).toBe('/dashboard');
  });

  it('rejects protocol-relative and backslash URLs', () => {
    expect(sanitizeNextPath('//evil.com')).toBe('/dashboard');
    expect(sanitizeNextPath('//evil.com/path')).toBe('/dashboard');
    expect(sanitizeNextPath('/\\evil.com')).toBe('/dashboard');
  });

  it('supports a custom fallback', () => {
    expect(sanitizeNextPath('//evil.com', '/')).toBe('/');
  });
});
