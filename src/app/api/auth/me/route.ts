import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json(session);
  } catch (error) {
    if (error instanceof Error && 'status' in error) {
      return NextResponse.json(
        { message: error.message },
        { status: (error as { status: number }).status },
      );
    }
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
}
