/**
 * The Nest session APIs resolve "current session" from a refresh token
 * (query/body or Nest cookies). This BFF uses Bearer mode and Next httpOnly
 * cookies, so the proxy must inject the Next refresh cookie into those calls.
 */

export function applySessionRefreshToken(options: {
  path: string;
  method: string;
  body?: string;
  refreshToken: string;
}): { path: string; body?: string } {
  const rawPath = options.path.startsWith('/') ? options.path : `/${options.path}`;
  const url = new URL(rawPath, 'http://bff.local');
  const pathname = url.pathname.replace(/^\//, '');
  const method = options.method.toUpperCase();

  if (method === 'GET' && pathname === 'auth/sessions') {
    if (!url.searchParams.has('refreshToken')) {
      url.searchParams.set('refreshToken', options.refreshToken);
    }
    return { path: `${url.pathname}${url.search}`, body: options.body };
  }

  if (method === 'POST' && pathname === 'auth/sessions/revoke-all') {
    let parsed: Record<string, unknown> = {};
    if (options.body) {
      try {
        parsed = JSON.parse(options.body) as Record<string, unknown>;
      } catch {
        parsed = {};
      }
    }
    if (typeof parsed.refreshToken !== 'string' || !parsed.refreshToken) {
      parsed.refreshToken = options.refreshToken;
    }
    return { path: rawPath, body: JSON.stringify(parsed) };
  }

  return { path: rawPath, body: options.body };
}
