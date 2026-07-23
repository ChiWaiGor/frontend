import { NextResponse } from 'next/server';
import { ApiRequestError } from '@/lib/api/errors';

export function toErrorResponse(error: unknown) {
  if (error instanceof Response) return error;

  if (error instanceof ApiRequestError) {
    return NextResponse.json(
      {
        statusCode: error.status,
        message: error.message,
        code: error.code,
        details: error.details,
        requestId: error.requestId,
      },
      { status: error.status },
    );
  }

  return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
}
