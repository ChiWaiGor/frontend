// The __Host- prefix requires Secure, Path=/ and no Domain attribute, which
// matches how these cookies are set. It is only usable over HTTPS, so fall
// back to unprefixed names when AUTH_COOKIE_SECURE is disabled (local dev).
// process.env is read directly (not via lib/env) so this module stays safe to
// import from the proxy/middleware runtime.
const useHostPrefix = process.env.AUTH_COOKIE_SECURE === 'true';

export const ACCESS_TOKEN_COOKIE = useHostPrefix ? '__Host-app_access_token' : 'app_access_token';
export const REFRESH_TOKEN_COOKIE = useHostPrefix
  ? '__Host-app_refresh_token'
  : 'app_refresh_token';

export const ACCESS_TOKEN_MAX_AGE = 15 * 60;
export const REFRESH_TOKEN_MAX_AGE = 7 * 24 * 60 * 60;
