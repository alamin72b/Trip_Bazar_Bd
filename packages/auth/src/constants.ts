/**
 * The name of the HTTP-only cookie that carries the raw session token.
 *
 * Both tripbazarbd.com and tripbazarbd.com/explore read this same cookie.
 * Because /explore is reverse-proxied through the main domain (see Stage 14),
 * the browser treats it as first-party and sends it automatically.
 */
export const SESSION_COOKIE_NAME = 'session';

/** Session lifetime, in days. Matches the existing production behaviour. */
export const SESSION_DURATION_DAYS = 7;

export const SESSION_DURATION_MS = SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000;

/**
 * Cookie options shared by every route that sets the session cookie.
 *
 * - httpOnly  : JavaScript cannot read the token, so XSS cannot steal it.
 * - secure    : HTTPS only in production (localhost is http, hence the check).
 * - sameSite  : "lax" still sends the cookie on top-level navigations,
 *               which is what makes "click a link into /explore/studio" work,
 *               while blocking it on cross-site POSTs (CSRF defence).
 * - path "/"  : so /explore/* receives it too.
 */
export function sessionCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    expires: expiresAt,
  };
}
