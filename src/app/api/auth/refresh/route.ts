import { NextResponse } from 'next/server';
import { toErrorResponse } from '@/lib/api/route-errors';
import { assertSameOrigin } from '@/lib/auth/csrf';
import { refreshTokens } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const tokens = await refreshTokens();
    if (!tokens) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
