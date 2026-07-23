import { API_V1_BASE } from '@/lib/env';
import { ApiRequestError, parseApiError } from '@/lib/api/errors';
import { isPublicApiPath } from '@/lib/api/public-paths';
import { logger } from '@/lib/logger';
import type { ApiError, AuthMe, AuthTokens, SuccessResponse } from '@/lib/api/types';
import {
  clearAuthCookies,
  getAccessToken,
  getRefreshToken,
  setAuthCookies,
} from '@/lib/auth/cookies';
import { applySessionRefreshToken } from '@/lib/auth/session-refresh-token';

type FetchInit = Omit<RequestInit, 'headers'> & {
  headers?: Record<string, string>;
};

function isApiErrorBody(data: unknown): data is ApiError {
  return (
    !!data &&
    typeof data === 'object' &&
    'statusCode' in data &&
    'code' in data &&
    'message' in data &&
    typeof (data as ApiError).statusCode === 'number' &&
    typeof (data as ApiError).code === 'string' &&
    typeof (data as ApiError).message === 'string'
  );
}

async function throwBackendError(response: Response, data: unknown): Promise<never> {
  // fetchBackend already consumed the body; reuse it when it looks like an ApiError.
  if (isApiErrorBody(data)) {
    throw new ApiRequestError(data);
  }
  throw await parseApiError(response);
}

async function fetchBackend<T>(
  path: string,
  init: FetchInit = {},
  accessToken?: string,
): Promise<{ response: Response; data: T | null }> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...init.headers,
  };

  if (init.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(`${API_V1_BASE}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  });

  if (response.status === 204) {
    return { response, data: null };
  }

  const contentType = response.headers.get('content-type');
  if (!contentType?.includes('application/json')) {
    return { response, data: null };
  }

  const data = (await response.json()) as T;
  return { response, data };
}

function logBackendFailure(path: string, response: Response, data: unknown): void {
  // 5xx indicates backend trouble worth surfacing in server logs; 4xx are
  // expected user-level failures (bad credentials, validation, permissions).
  if (response.status < 500) return;

  const requestId =
    data && typeof data === 'object' && 'requestId' in data
      ? (data as { requestId?: string }).requestId
      : undefined;

  logger.error('Backend request failed', {
    path,
    status: response.status,
    requestId,
  });
}

// The backend rotates refresh tokens and treats reuse of a rotated token as
// theft (revoking the whole token family). Deduplicate concurrent refreshes so
// parallel 401s share a single backend call instead of racing each other.
let inflightRefresh: { token: string; promise: Promise<AuthTokens | null> } | null = null;

async function performRefresh(refreshToken: string): Promise<AuthTokens | null> {
  const { response, data } = await fetchBackend<AuthTokens>('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });

  if (!response.ok || !data?.accessToken || !data.refreshToken) {
    logBackendFailure('/auth/refresh', response, data);
    if (!response.ok && response.status !== 401 && response.status !== 403) {
      logger.warn('Token refresh failed', { status: response.status });
    }
    await clearAuthCookies();
    return null;
  }

  await setAuthCookies(data);
  return data;
}

export async function refreshTokens(): Promise<AuthTokens | null> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;

  if (inflightRefresh?.token === refreshToken) {
    return inflightRefresh.promise;
  }

  const promise = performRefresh(refreshToken).finally(() => {
    if (inflightRefresh?.token === refreshToken) {
      inflightRefresh = null;
    }
  });

  inflightRefresh = { token: refreshToken, promise };
  return promise;
}

export async function apiRequest<T>(
  path: string,
  init: FetchInit = {},
  retryOnUnauthorized = true,
): Promise<{ response: Response; data: T | null }> {
  const normalizedPath = path.replace(/^\//, '').split('?')[0];
  const isPublic = isPublicApiPath(normalizedPath);

  let accessToken = await getAccessToken();
  let result = await fetchBackend<T>(path, init, accessToken);

  if (result.response.status === 401 && retryOnUnauthorized && !isPublic) {
    const tokens = await refreshTokens();
    if (!tokens) return result;
    accessToken = tokens.accessToken;
    result = await fetchBackend<T>(path, init, accessToken);
  }

  if (!result.response.ok) {
    logBackendFailure(path, result.response, result.data);
  }

  return result;
}

export async function apiRequestJson<T>(path: string, init: FetchInit = {}): Promise<T> {
  const { response, data } = await apiRequest<T>(path, init);

  if (!response.ok) {
    throw await throwBackendError(response, data);
  }

  return data as T;
}

export async function getSession(): Promise<AuthMe | null> {
  const accessToken = await getAccessToken();
  const refreshToken = await getRefreshToken();

  if (!accessToken && !refreshToken) {
    return null;
  }

  try {
    return await apiRequestJson<AuthMe>('/auth/me');
  } catch {
    await clearAuthCookies();
    return null;
  }
}

export async function loginWithCredentials(email: string, password: string): Promise<AuthTokens> {
  const { response, data } = await fetchBackend<AuthTokens>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok || !data?.accessToken || !data.refreshToken) {
    throw await throwBackendError(response, data);
  }

  await setAuthCookies(data);
  return data;
}

export async function registerWithCredentials(
  email: string,
  password: string,
): Promise<SuccessResponse> {
  // Register no longer issues tokens: the backend returns a uniform
  // { success: true } (including for duplicate emails) and clients must
  // verify email then call login.
  const { response, data } = await fetchBackend<SuccessResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok || !data?.success) {
    throw await throwBackendError(response, data);
  }

  return data;
}

export async function logoutSession(refreshToken?: string): Promise<void> {
  const token = refreshToken ?? (await getRefreshToken());

  try {
    await apiRequest('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: token }),
    });
  } catch {
    // best effort
  }

  await clearAuthCookies();
}

export async function changePasswordWithCredentials(
  currentPassword: string,
  newPassword: string,
): Promise<SuccessResponse> {
  let accessToken = await getAccessToken();
  if (!accessToken) {
    const tokens = await refreshTokens();
    accessToken = tokens?.accessToken;
  }
  if (!accessToken) {
    throw new ApiRequestError({
      statusCode: 401,
      code: 'UNAUTHORIZED',
      message: 'Unauthorized',
      timestamp: new Date().toISOString(),
      path: '/auth/change-password',
    });
  }

  const body = JSON.stringify({ currentPassword, newPassword });
  let { response, data } = await fetchBackend<SuccessResponse>(
    '/auth/change-password',
    { method: 'POST', body },
    accessToken,
  );

  // Wrong current password is also 401 — don't treat it as an expired access token.
  if (response.status === 401 && !(isApiErrorBody(data) && /password/i.test(data.message))) {
    const tokens = await refreshTokens();
    if (tokens) {
      ({ response, data } = await fetchBackend<SuccessResponse>(
        '/auth/change-password',
        { method: 'POST', body },
        tokens.accessToken,
      ));
    }
  }

  if (!response.ok || !data?.success) {
    throw await throwBackendError(response, data);
  }

  // Backend revokes every refresh token and blacklists the access jti.
  // Nest only clears its own cookies for web clients — clear ours explicitly.
  await clearAuthCookies();
  return data;
}

export async function proxyToBackend(path: string, request: Request): Promise<Response> {
  const url = new URL(request.url);
  const query = url.search;
  let targetPath = `${path}${query}`;
  let body: string | undefined;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    body = await request.text();
  }

  const refreshToken = await getRefreshToken();
  if (refreshToken) {
    const rewritten = applySessionRefreshToken({
      path: targetPath,
      method: request.method,
      body,
      refreshToken,
    });
    targetPath = rewritten.path;
    body = rewritten.body;
  }

  const headers: Record<string, string> = {
    Accept: request.headers.get('accept') ?? 'application/json',
  };

  const contentType = request.headers.get('content-type');
  if (contentType) {
    headers['Content-Type'] = contentType;
  } else if (body) {
    headers['Content-Type'] = 'application/json';
  }

  const { response, data } = await apiRequest<unknown>(
    targetPath.startsWith('/') ? targetPath : `/${targetPath}`,
    {
      method: request.method,
      headers,
      body: body || undefined,
    },
  );

  if (response.status === 204) {
    return new Response(null, { status: 204 });
  }

  if (data !== null) {
    return Response.json(data, { status: response.status });
  }

  const text = await response.text();
  return new Response(text, {
    status: response.status,
    headers: { 'Content-Type': response.headers.get('content-type') ?? 'text/plain' },
  });
}
