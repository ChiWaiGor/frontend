import { NextResponse } from 'next/server';
import { assertSameOrigin, readJsonBody } from '@/lib/auth/csrf';
import { logoutSession } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody<{ refreshToken?: string }>(request);
    await logoutSession(body?.refreshToken);
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Response) return error;
    return NextResponse.json({ success: true });
  }
}
