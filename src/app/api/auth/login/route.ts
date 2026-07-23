import { NextResponse } from 'next/server';
import { toErrorResponse } from '@/lib/api/route-errors';
import { assertSameOrigin, readJsonBody } from '@/lib/auth/csrf';
import { loginWithCredentials } from '@/lib/auth/session';
import { loginSchema } from '@/lib/validation/auth';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody<unknown>(request);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { statusCode: 400, code: 'VALIDATION_FAILED', message: 'Email and password are required' },
        { status: 400 },
      );
    }
    await loginWithCredentials(parsed.data.email, parsed.data.password);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
