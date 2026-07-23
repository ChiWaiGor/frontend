import { NextResponse } from 'next/server';
import { z } from 'zod';
import { toErrorResponse } from '@/lib/api/route-errors';
import { assertSameOrigin, readJsonBody } from '@/lib/auth/csrf';
import { registerWithCredentials } from '@/lib/auth/session';
import { emailSchema, passwordSchema } from '@/lib/validation/auth';

const registerBodySchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody<unknown>(request);
    const parsed = registerBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          statusCode: 400,
          code: 'VALIDATION_FAILED',
          message: 'Invalid registration details',
          details: parsed.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            code: issue.code,
            message: issue.message,
          })),
        },
        { status: 400 },
      );
    }
    await registerWithCredentials(parsed.data.email, parsed.data.password);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
