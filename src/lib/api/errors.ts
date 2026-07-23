import type { ApiError } from './types';

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: ApiError['code'];
  readonly details?: ApiError['details'];
  readonly requestId?: string;

  constructor(error: ApiError) {
    super(error.message);
    this.name = 'ApiRequestError';
    this.status = error.statusCode;
    this.code = error.code;
    this.details = error.details;
    this.requestId = error.requestId;
  }
}

export async function parseApiError(response: Response): Promise<ApiRequestError> {
  try {
    const body = (await response.json()) as ApiError;
    if (body.statusCode && body.code && body.message) {
      return new ApiRequestError(body);
    }
  } catch {
    // fall through
  }

  return new ApiRequestError({
    statusCode: response.status,
    code: response.status === 401 ? 'UNAUTHORIZED' : 'INTERNAL_ERROR',
    message: response.statusText || 'Request failed',
    timestamp: new Date().toISOString(),
    path: response.url,
  });
}

export function isRateLimitError(error: unknown): error is ApiRequestError {
  return (
    error instanceof ApiRequestError && (error.status === 429 || error.code === 'TOO_MANY_REQUESTS')
  );
}

// The backend locks accounts after repeated failed logins and returns a 401
// whose message directs the user to reset their password.
export function isAccountLockedError(error: unknown): error is ApiRequestError {
  return error instanceof ApiRequestError && error.status === 401 && /locked/i.test(error.message);
}

export function friendlyErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (isRateLimitError(error)) {
    return 'Too many requests. Please wait a moment and try again.';
  }
  if (error instanceof ApiRequestError) {
    // Include the request reference for server errors so users can report it.
    if (error.status >= 500 && error.requestId) {
      return `${error.message} (Ref: ${error.requestId})`;
    }
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

export function getFieldErrors(error: ApiRequestError): Record<string, string> {
  if (!error.details?.length) return {};
  return error.details.reduce<Record<string, string>>((acc, detail) => {
    if (detail.path) {
      acc[detail.path] = detail.message;
    }
    return acc;
  }, {});
}
