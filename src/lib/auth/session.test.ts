import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const cookieStore = new Map<string, string>();

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieStore.has(name) ? { name, value: cookieStore.get(name)! } : undefined,
    set: (name: string, value: string) => {
      cookieStore.set(name, value);
    },
    delete: (name: string) => {
      cookieStore.delete(name);
    },
  }),
}));

import {
  refreshTokens,
  registerWithCredentials,
  changePasswordWithCredentials,
} from '@/lib/auth/session';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from '@/lib/auth/constants';

describe('changePasswordWithCredentials', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    cookieStore.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('clears auth cookies after a successful password change', async () => {
    cookieStore.set(ACCESS_TOKEN_COOKIE, 'access');
    cookieStore.set(REFRESH_TOKEN_COOKIE, 'refresh');
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(changePasswordWithCredentials('Password1', 'Password2')).resolves.toEqual({
      success: true,
    });
    expect(cookieStore.has(ACCESS_TOKEN_COOKIE)).toBe(false);
    expect(cookieStore.has(REFRESH_TOKEN_COOKIE)).toBe(false);
  });

  it('does not clear cookies when the backend rejects the change', async () => {
    cookieStore.set(ACCESS_TOKEN_COOKIE, 'access');
    cookieStore.set(REFRESH_TOKEN_COOKIE, 'refresh');
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          statusCode: 401,
          code: 'UNAUTHORIZED',
          message: 'Invalid current password',
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(changePasswordWithCredentials('wrong', 'Password2')).rejects.toMatchObject({
      status: 401,
      message: 'Invalid current password',
    });
    expect(cookieStore.get(ACCESS_TOKEN_COOKIE)).toBe('access');
    expect(cookieStore.get(REFRESH_TOKEN_COOKIE)).toBe('refresh');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('registerWithCredentials', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    cookieStore.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('succeeds on { success: true } without setting auth cookies', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(registerWithCredentials('user@example.com', 'Password1')).resolves.toEqual({
      success: true,
    });
    expect(cookieStore.has(ACCESS_TOKEN_COOKIE)).toBe(false);
    expect(cookieStore.has(REFRESH_TOKEN_COOKIE)).toBe(false);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/auth/register'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'user@example.com', password: 'Password1' }),
      }),
    );
  });

  it('throws when the backend rejects registration', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          statusCode: 400,
          code: 'VALIDATION_FAILED',
          message: 'Invalid registration details',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(registerWithCredentials('bad', 'short')).rejects.toMatchObject({
      status: 400,
      code: 'VALIDATION_FAILED',
      message: 'Invalid registration details',
    });
    expect(cookieStore.has(ACCESS_TOKEN_COOKIE)).toBe(false);
  });
});

describe('refreshTokens', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    cookieStore.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function mockRefreshResponse() {
    fetchMock.mockImplementation(
      () =>
        new Promise((resolve) =>
          setTimeout(
            () =>
              resolve(
                new Response(
                  JSON.stringify({ accessToken: 'new-access', refreshToken: 'new-refresh' }),
                  { status: 200, headers: { 'Content-Type': 'application/json' } },
                ),
              ),
            10,
          ),
        ),
    );
  }

  it('returns null when no refresh cookie is present', async () => {
    expect(await refreshTokens()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refreshes and stores the rotated tokens', async () => {
    cookieStore.set(REFRESH_TOKEN_COOKIE, 'old-refresh');
    mockRefreshResponse();

    const tokens = await refreshTokens();
    expect(tokens).toEqual({ accessToken: 'new-access', refreshToken: 'new-refresh' });
    expect(cookieStore.get(ACCESS_TOKEN_COOKIE)).toBe('new-access');
    expect(cookieStore.get(REFRESH_TOKEN_COOKIE)).toBe('new-refresh');
  });

  it('deduplicates concurrent refreshes of the same token', async () => {
    cookieStore.set(REFRESH_TOKEN_COOKIE, 'old-refresh');
    mockRefreshResponse();

    const [first, second, third] = await Promise.all([
      refreshTokens(),
      refreshTokens(),
      refreshTokens(),
    ]);

    // A single backend call serves all concurrent callers; a second call with
    // the already-rotated token would trigger the backend's reuse detection.
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first).toEqual(second);
    expect(second).toEqual(third);
  });

  it('clears cookies when the backend rejects the refresh token', async () => {
    cookieStore.set(ACCESS_TOKEN_COOKIE, 'stale-access');
    cookieStore.set(REFRESH_TOKEN_COOKIE, 'revoked-refresh');
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ statusCode: 401, code: 'UNAUTHORIZED', message: 'Invalid refresh token' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    expect(await refreshTokens()).toBeNull();
    expect(cookieStore.has(ACCESS_TOKEN_COOKIE)).toBe(false);
    expect(cookieStore.has(REFRESH_TOKEN_COOKIE)).toBe(false);
  });
});
