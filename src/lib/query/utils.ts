'use client';

import { toast } from 'sonner';
import { ApiRequestError, friendlyErrorMessage } from '@/lib/api/errors';

export function handleMutationError(
  error: unknown,
  _vars?: unknown,
  fallback = 'Something went wrong',
) {
  toast.error(friendlyErrorMessage(error, fallback));
}

export async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    ...init,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json();

  if (!response.ok) {
    throw new ApiRequestError(data);
  }

  return data as T;
}
