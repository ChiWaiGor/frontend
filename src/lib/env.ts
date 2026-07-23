import { z } from 'zod';

const serverSchema = z
  .object({
    API_URL: z.string().url(),
    AUTH_COOKIE_SECURE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),
    AUTH_COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
    OPENAPI_SPEC: z.string().default('../cursor-3/openapi/client.json'),
  })
  .refine((env) => !(env.AUTH_COOKIE_SAMESITE === 'none' && !env.AUTH_COOKIE_SECURE), {
    message: 'AUTH_COOKIE_SAMESITE=none requires AUTH_COOKIE_SECURE=true',
    path: ['AUTH_COOKIE_SAMESITE'],
  });

const clientSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url(),
});

function parseEnv<T extends z.ZodTypeAny>(schema: T, source: Record<string, string | undefined>) {
  const result = schema.safeParse(source);
  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment variables:\n${formatted}`);
  }
  return result.data;
}

export const serverEnv = parseEnv(serverSchema, {
  API_URL: process.env.API_URL,
  AUTH_COOKIE_SECURE: process.env.AUTH_COOKIE_SECURE,
  AUTH_COOKIE_SAMESITE: process.env.AUTH_COOKIE_SAMESITE,
  OPENAPI_SPEC: process.env.OPENAPI_SPEC,
});

export const clientEnv = parseEnv(clientSchema, {
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
});

export const API_V1_BASE = `${serverEnv.API_URL}/api/v1`;
