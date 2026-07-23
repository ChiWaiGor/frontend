import { toErrorResponse } from '@/lib/api/route-errors';
import { assertSameOrigin } from '@/lib/auth/csrf';
import { proxyToBackend } from '@/lib/auth/session';

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

async function handle(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { path } = await context.params;
    const joined = path.join('/');
    return await proxyToBackend(joined, request);
  } catch (error) {
    return toErrorResponse(error);
  }
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
