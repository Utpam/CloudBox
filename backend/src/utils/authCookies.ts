import type { CookieOptions } from 'express';
import { env } from '../config/env.js';
import { REFRESH_TOKEN_TTL_MS } from './tokens.js';

export const REFRESH_COOKIE_NAME = 'cloudbox_refresh';

// Returns the shared options for the refresh-token cookie.
export const getRefreshCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/api/auth',
  maxAge: REFRESH_TOKEN_TTL_MS,
});

// Uses the same cookie attributes without extending its expiry when clearing it.
export const getRefreshCookieClearOptions = (): CookieOptions => {
  const options = getRefreshCookieOptions();
  delete options.maxAge;
  return options;
};
