export const PUBLIC_API_PATHS = new Set([
  'auth/register',
  'auth/login',
  'auth/refresh',
  'auth/password-reset/request',
  'auth/password-reset/confirm',
  'auth/email-verification/confirm',
]);

export function isPublicApiPath(path: string): boolean {
  const normalized = path.replace(/^\//, '').split('?')[0];
  return PUBLIC_API_PATHS.has(normalized);
}
