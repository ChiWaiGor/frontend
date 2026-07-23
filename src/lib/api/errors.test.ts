import { describe, expect, it } from 'vitest';
import {
  ApiRequestError,
  friendlyErrorMessage,
  isAccountLockedError,
  isRateLimitError,
  parseApiError,
} from '@/lib/api/errors';
import type { ApiError } from '@/lib/api/types';

function makeError(overrides: Partial<ApiError> = {}): ApiRequestError {
  return new ApiRequestError({
    statusCode: 400,
    code: 'BAD_REQUEST',
    message: 'Bad request',
    timestamp: new Date().toISOString(),
    path: '/api/v1/test',
    ...overrides,
  } as ApiError);
}

describe('parseApiError', () => {
  it('parses a structured backend error body', async () => {
    const response = new Response(
      JSON.stringify({
        statusCode: 409,
        code: 'CONFLICT',
        message: 'Email already registered',
        requestId: 'req-123',
      }),
      { status: 409, headers: { 'Content-Type': 'application/json' } },
    );

    const error = await parseApiError(response);
    expect(error.status).toBe(409);
    expect(error.code).toBe('CONFLICT');
    expect(error.message).toBe('Email already registered');
    expect(error.requestId).toBe('req-123');
  });

  it('falls back for non-JSON responses', async () => {
    const response = new Response('<html>bad gateway</html>', {
      status: 502,
      statusText: 'Bad Gateway',
    });

    const error = await parseApiError(response);
    expect(error.status).toBe(502);
    expect(error.code).toBe('INTERNAL_ERROR');
  });

  it('maps 401 fallback to UNAUTHORIZED', async () => {
    const response = new Response(null, { status: 401, statusText: 'Unauthorized' });
    const error = await parseApiError(response);
    expect(error.code).toBe('UNAUTHORIZED');
  });
});

describe('isRateLimitError', () => {
  it('detects 429 responses', () => {
    expect(isRateLimitError(makeError({ statusCode: 429, code: 'TOO_MANY_REQUESTS' }))).toBe(true);
    expect(isRateLimitError(makeError())).toBe(false);
    expect(isRateLimitError(new Error('nope'))).toBe(false);
  });
});

describe('isAccountLockedError', () => {
  it('detects the backend lockout message', () => {
    const locked = makeError({
      statusCode: 401,
      code: 'UNAUTHORIZED',
      message:
        'Account is locked due to too many failed login attempts. Reset your password to regain access.',
    });
    expect(isAccountLockedError(locked)).toBe(true);
  });

  it('ignores regular invalid credentials', () => {
    const invalid = makeError({
      statusCode: 401,
      code: 'UNAUTHORIZED',
      message: 'Invalid credentials',
    });
    expect(isAccountLockedError(invalid)).toBe(false);
  });
});

describe('friendlyErrorMessage', () => {
  it('returns a friendly message for rate limits', () => {
    const error = makeError({ statusCode: 429, code: 'TOO_MANY_REQUESTS', message: 'Throttled' });
    expect(friendlyErrorMessage(error)).toContain('Too many requests');
  });

  it('appends the request reference for server errors', () => {
    const error = makeError({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: 'Internal error',
      requestId: 'req-500',
    });
    expect(friendlyErrorMessage(error)).toBe('Internal error (Ref: req-500)');
  });

  it('uses the fallback for unknown values', () => {
    expect(friendlyErrorMessage('boom', 'Fallback message')).toBe('Fallback message');
  });
});
