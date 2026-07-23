import { clientEnv } from '@/lib/env';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function forbidden(): Response {
  return new Response(JSON.stringify({ message: 'Forbidden' }), {
    status: 403,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function assertSameOrigin(request: Request): void {
  if (!MUTATING_METHODS.has(request.method)) return;

  const origin = request.headers.get('origin');
  const secFetchSite = request.headers.get('sec-fetch-site');

  // Browsers always send at least one of these on mutating requests;
  // absence of both means we cannot establish the request's provenance.
  if (!origin && !secFetchSite) {
    throw forbidden();
  }

  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'same-site') {
    throw forbidden();
  }

  if (origin && origin !== clientEnv.NEXT_PUBLIC_APP_URL) {
    throw forbidden();
  }
}

export async function readJsonBody<T>(request: Request): Promise<T | undefined> {
  const contentType = request.headers.get('content-type');
  if (!contentType?.includes('application/json')) return undefined;

  try {
    return (await request.json()) as T;
  } catch {
    return undefined;
  }
}
