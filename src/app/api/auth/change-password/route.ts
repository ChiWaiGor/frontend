import { NextResponse } from 'next/server';
import { z } from 'zod';
import { toErrorResponse } from '@/lib/api/route-errors';
import { assertSameOrigin, readJsonBody } from '@/lib/auth/csrf';
import { changePasswordWithCredentials } from '@/lib/auth/session';
import { passwordSchema } from '@/lib/validation/auth';

const changePasswordBodySchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema,
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody<unknown>(request);
    const parsed = changePasswordBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          statusCode: 400,
          code: 'VALIDATION_FAILED',
          message: 'Invalid password details',
          details: parsed.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            code: issue.code,
            message: issue.message,
          })),
        },
        { status: 400 },
      );
    }

    await changePasswordWithCredentials(
      parsed.data.currentPassword,
      parsed.data.newPassword,
    );
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
