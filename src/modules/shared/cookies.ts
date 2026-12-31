import type { CookieOptions, Request, Response } from 'express';
import { loadServerEnv } from './env';

export const SESSION_COOKIE_NAME = 'tn_session';
export const REFRESH_COOKIE_NAME = 'tn_refresh';
export const CSRF_COOKIE_NAME = 'tn_csrf';

export function isHttpsRequest(req: Request): boolean {
  if (req.secure) {
    return true;
  }
  const forwardedProto = req.headers['x-forwarded-proto'];
  if (typeof forwardedProto === 'string') {
    const first = forwardedProto.split(',')[0].trim().toLowerCase();
    if (first === 'https') {
      return true;
    }
  }
  return false;
}

export function getAuthCookieTtls(): { accessTtlMs: number; refreshTtlMs: number } {
  const accessMinutes = Number(process.env.AUTH_ACCESS_TTL_MINUTES ?? '60');
  const refreshDays = Number(process.env.AUTH_REFRESH_TTL_DAYS ?? '30');
  const safeAccessMin = Number.isFinite(accessMinutes) && accessMinutes > 0 ? Math.min(accessMinutes, 1440) : 60;
  const safeRefreshDays = Number.isFinite(refreshDays) && refreshDays > 0 ? Math.min(refreshDays, 90) : 30;
  return {
    accessTtlMs: safeAccessMin * 60 * 1000,
    refreshTtlMs: safeRefreshDays * 24 * 60 * 60 * 1000,
  };
}

function appendRawCookie(res: Response, headerValue: string): void {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', [headerValue]);
    return;
  }
  if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, headerValue]);
    return;
  }
  res.setHeader('Set-Cookie', [String(existing), headerValue]);
}

function buildCookieString(name: string, value: string, options: CookieOptions & { partitioned?: boolean }): string {
  const parts: string[] = [`${name}=${encodeURIComponent(value)}`];
  parts.push(`Path=${options.path ?? '/'}`);
  if (options.maxAge !== undefined) {
    parts.push(`Max-Age=${Math.max(0, Math.floor(options.maxAge / 1000))}`);
  }
  if (options.expires) {
    parts.push(`Expires=${options.expires.toUTCString()}`);
  }
  if (options.httpOnly) {
    parts.push('HttpOnly');
  }
  if (options.secure) {
    parts.push('Secure');
  }
  if (options.sameSite) {
    const s = String(options.sameSite);
    parts.push(`SameSite=${s.charAt(0).toUpperCase()}${s.slice(1)}`);
  }
  if (options.partitioned && options.secure) {
    parts.push('Partitioned');
  }
  return parts.join('; ');
}

function useCrossSiteCookieMode(req: Request): boolean {
  const env = loadServerEnv();
  return isHttpsRequest(req) || env.nodeEnv === 'production';
}

export function setSessionCookies(
  req: Request,
  res: Response,
  params: { accessToken: string; refreshToken: string; accessMaxAgeMs: number; refreshMaxAgeMs: number },
): void {
  const secureCrossSite = useCrossSiteCookieMode(req);
  const common = {
    httpOnly: true,
    secure: secureCrossSite,
    sameSite: secureCrossSite ? ('none' as const) : ('lax' as const),
    partitioned: secureCrossSite,
  };

  appendRawCookie(
    res,
    buildCookieString(SESSION_COOKIE_NAME, params.accessToken, {
      ...common,
      path: '/',
      maxAge: params.accessMaxAgeMs,
    }),
  );

  appendRawCookie(
    res,
    buildCookieString(REFRESH_COOKIE_NAME, params.refreshToken, {
      ...common,
      path: '/api/v1/auth/refresh',
      maxAge: params.refreshMaxAgeMs,
    }),
  );
}

export function setCsrfCookie(req: Request, res: Response, csrfToken: string): void {
  const secureCrossSite = useCrossSiteCookieMode(req);
  appendRawCookie(
    res,
    buildCookieString(CSRF_COOKIE_NAME, csrfToken, {
      path: '/',
      httpOnly: false,
      secure: secureCrossSite,
      sameSite: secureCrossSite ? ('none' as const) : ('lax' as const),
      partitioned: secureCrossSite,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    }),
  );
}

export function clearAuthCookies(req: Request, res: Response): void {
  const secureCrossSite = useCrossSiteCookieMode(req);
  const expired = new Date(0);
  const common = {
    httpOnly: true,
    secure: secureCrossSite,
    sameSite: secureCrossSite ? ('none' as const) : ('lax' as const),
    partitioned: secureCrossSite,
    maxAge: 0,
    expires: expired,
  };

  appendRawCookie(res, buildCookieString(SESSION_COOKIE_NAME, '', { ...common, path: '/' }));
  appendRawCookie(
    res,
    buildCookieString(REFRESH_COOKIE_NAME, '', { ...common, path: '/api/v1/auth/refresh' }),
  );
}

export function readCookieValue(req: Request, name: string): string | null {
  const cookies = (req as Request & { cookies?: Record<string, unknown> }).cookies;
  if (cookies && typeof cookies[name] === 'string' && cookies[name]) {
    return cookies[name] as string;
  }
  const rawHeader = req.headers.cookie;
  if (!rawHeader) {
    return null;
  }
  for (const part of rawHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    if (key === name) {
      try {
        return decodeURIComponent(part.slice(eqIdx + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}
