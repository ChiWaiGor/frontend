import { describe, expect, it } from 'vitest';
import { applySessionRefreshToken } from '@/lib/auth/session-refresh-token';

describe('applySessionRefreshToken', () => {
  it('adds refreshToken to GET /auth/sessions', () => {
    expect(
      applySessionRefreshToken({
        path: 'auth/sessions',
        method: 'GET',
        refreshToken: 'rt-1',
      }),
    ).toEqual({ path: '/auth/sessions?refreshToken=rt-1', body: undefined });
  });

  it('preserves an existing refreshToken query param', () => {
    expect(
      applySessionRefreshToken({
        path: '/auth/sessions?refreshToken=explicit',
        method: 'GET',
        refreshToken: 'rt-1',
      }),
    ).toEqual({
      path: '/auth/sessions?refreshToken=explicit',
      body: undefined,
    });
  });

  it('injects refreshToken into revoke-all body', () => {
    expect(
      applySessionRefreshToken({
        path: 'auth/sessions/revoke-all',
        method: 'POST',
        body: JSON.stringify({ exceptCurrent: true }),
        refreshToken: 'rt-1',
      }),
    ).toEqual({
      path: '/auth/sessions/revoke-all',
      body: JSON.stringify({ exceptCurrent: true, refreshToken: 'rt-1' }),
    });
  });

  it('does not overwrite an explicit revoke-all refreshToken', () => {
    expect(
      applySessionRefreshToken({
        path: '/auth/sessions/revoke-all',
        method: 'POST',
        body: JSON.stringify({ exceptCurrent: true, refreshToken: 'explicit' }),
        refreshToken: 'rt-1',
      }),
    ).toEqual({
      path: '/auth/sessions/revoke-all',
      body: JSON.stringify({ exceptCurrent: true, refreshToken: 'explicit' }),
    });
  });

  it('leaves unrelated paths untouched', () => {
    expect(
      applySessionRefreshToken({
        path: 'auth/me',
        method: 'GET',
        refreshToken: 'rt-1',
      }),
    ).toEqual({ path: '/auth/me', body: undefined });
  });
});
