const DEFAULT_NEXT_PATH = '/dashboard';

/**
 * Restricts a post-login redirect target to same-app relative paths.
 * Rejects protocol-relative URLs (`//evil.com`), backslash variants
 * (`/\evil.com`), and anything not starting with a single `/`.
 */
export function sanitizeNextPath(
  next: string | null | undefined,
  fallback: string = DEFAULT_NEXT_PATH,
): string {
  if (!next) return fallback;
  if (!next.startsWith('/')) return fallback;
  if (next.startsWith('//') || next.startsWith('/\\')) return fallback;
  return next;
}
