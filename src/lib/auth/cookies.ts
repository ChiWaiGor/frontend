import { cookies } from 'next/headers';
import type { ResponseCookie } from 'next/dist/compiled/@edge-runtime/cookies';
import { serverEnv } from '@/lib/env';
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_MAX_AGE,
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_MAX_AGE,
} from './constants';
import type { AuthTokens } from '@/lib/api/types';

function baseCookieOptions(maxAge: number): Partial<ResponseCookie> {
  return {
    httpOnly: true,
    secure: serverEnv.AUTH_COOKIE_SECURE,
    sameSite: serverEnv.AUTH_COOKIE_SAMESITE,
    path: '/',
    maxAge,
  };
}

export async function getAccessToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(ACCESS_TOKEN_COOKIE)?.value;
}

export async function getRefreshToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(REFRESH_TOKEN_COOKIE)?.value;
}

export async function setAuthCookies(tokens: AuthTokens): Promise<void> {
  const store = await cookies();
  try {
    store.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, baseCookieOptions(ACCESS_TOKEN_MAX_AGE));
    store.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, baseCookieOptions(REFRESH_TOKEN_MAX_AGE));
  } catch {
    // Cookie writes throw during Server Component rendering. The refreshed
    // tokens still serve the current request; persistence happens on the next
    // request through a Route Handler or the proxy.
  }
}

export async function clearAuthCookies(): Promise<void> {
  const store = await cookies();
  try {
    store.delete(ACCESS_TOKEN_COOKIE);
    store.delete(REFRESH_TOKEN_COOKIE);
  } catch {
    // Cookie writes throw during Server Component rendering; treat clearing as
    // best-effort there (the caller still handles the failed session).
  }
}

export function hasAccessTokenCookie(cookieHeader: string | null | undefined): boolean {
  if (!cookieHeader) return false;
  return cookieHeader.includes(`${ACCESS_TOKEN_COOKIE}=`);
}
