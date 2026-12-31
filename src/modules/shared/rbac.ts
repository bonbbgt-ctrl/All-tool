import type { Request, Response, NextFunction } from 'express';
import { isDatabaseConfigured } from '../../../database/client';
import { findActiveSessionByAccessTokenHash } from '../auth/repository';
import type { RoleCode } from '../../types';
import { CSRF_COOKIE_NAME, readCookieValue, SESSION_COOKIE_NAME } from './cookies';
import { hashOpaqueToken, timingSafeEqualStrings, verifyCsrfTokenFormat } from './crypto';
import { loadServerEnv } from './env';
import { sendError } from './http';

export interface AuthenticatedContext {
  userId: string;
  sessionId: string;
  familyId: string;
  email: string;
  role: RoleCode;
  emailVerified: boolean;
}

export type AuthenticatedRequest = Request & { auth?: AuthenticatedContext };

export const ROLE_PERMISSIONS: Record<RoleCode, string[]> = {
  super_admin: ['*'],
  admin: ['tools:*', 'categories:*', 'content:*', 'users:read', 'settings:read', 'analytics:read'],
  editor: ['content:*', 'tools:translate'],
  user: ['profile:self', 'tools:use'],
};

export function hasPermission(role: RoleCode, permission: string): boolean {
  const grants = ROLE_PERMISSIONS[role];
  if (!grants) {
    return false;
  }
  if (grants.includes('*')) {
    return true;
  }
  if (grants.includes(permission)) {
    return true;
  }
  const [scope] = permission.split(':');
  return Boolean(scope && grants.includes(`${scope}:*`));
}

/**
 * Resolves an authenticated session from the HttpOnly tn_session cookie against PostgreSQL.
 * Never trusts client-supplied role headers or localStorage tokens.
 */
export async function attachSessionIfPresent(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  if (!isDatabaseConfigured()) {
    next();
    return;
  }

  const rawToken = readCookieValue(req, SESSION_COOKIE_NAME);
  if (!rawToken) {
    next();
    return;
  }

  try {
    const tokenHash = hashOpaqueToken(rawToken);
    const session = await findActiveSessionByAccessTokenHash(tokenHash);
    if (session && session.status === 'active') {
      (req as AuthenticatedRequest).auth = {
        userId: session.profileId,
        sessionId: session.sessionId,
        familyId: session.familyId,
        email: session.email,
        role: session.roleCode as RoleCode,
        emailVerified: Boolean(session.emailVerifiedAt),
      };
    }
  } catch {
    // Treat DB read failure safely as unauthenticated; specific auth routes surface 503 explicitly.
  }

  next();
}

function isOriginAllowed(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) {
    return true;
  }
  const env = loadServerEnv();
  const normalized = origin.replace(/\/+$/, '');
  if (env.corsOrigins.includes(normalized)) {
    return true;
  }
  try {
    const originHost = new URL(normalized).host.toLowerCase();
    const forwardedHost = typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host'].split(',')[0].trim().toLowerCase()
      : '';
    const directHost = typeof req.headers.host === 'string' ? req.headers.host.trim().toLowerCase() : '';
    return Boolean((forwardedHost && originHost === forwardedHost) || (directHost && originHost === directHost));
  } catch {
    return false;
  }
}

/**
 * CSRF guard for state-changing requests (POST/PUT/PATCH/DELETE).
 * Checks Origin against allowlist/Host AND validates double-submit HMAC token (X-CSRF-Token vs tn_csrf cookie).
 */
export function requireCsrf(req: Request, res: Response, next: NextFunction): void {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    next();
    return;
  }

  if (!isOriginAllowed(req)) {
    sendError(req, res, 403, 'CSRF_ORIGIN_MISMATCH', 'Request origin is not permitted.');
    return;
  }

  const cookieToken = readCookieValue(req, CSRF_COOKIE_NAME);
  const headerToken = typeof req.headers['x-csrf-token'] === 'string' ? req.headers['x-csrf-token'].trim() : '';
  const env = loadServerEnv();

  if (!cookieToken || !headerToken) {
    sendError(req, res, 403, 'CSRF_TOKEN_MISSING', 'Missing CSRF protection token.');
    return;
  }

  if (!timingSafeEqualStrings(cookieToken, headerToken) || !verifyCsrfTokenFormat(cookieToken, env.sessionSecret)) {
    sendError(req, res, 403, 'CSRF_TOKEN_INVALID', 'Invalid CSRF protection token.');
    return;
  }

  next();
}

/**
 * Requires an active server-verified session.
 * Returns 503 DATABASE_NOT_CONFIGURED when database is unset so callers never confuse outage with logout.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!isDatabaseConfigured()) {
    sendError(
      req,
      res,
      503,
      'DATABASE_NOT_CONFIGURED',
      'Database service is not configured yet. Please set DATABASE_URL on the server.',
    );
    return;
  }

  const auth = (req as AuthenticatedRequest).auth;
  if (!auth) {
    sendError(req, res, 401, 'UNAUTHENTICATED', 'Authentication is required for this endpoint.');
    return;
  }

  next();
}

/**
 * Requires an authenticated session AND one of the allowed RBAC roles.
 */
export function requireRole(allowedRoles: RoleCode[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!isDatabaseConfigured()) {
      sendError(
        req,
        res,
        503,
        'DATABASE_NOT_CONFIGURED',
        'Database service is not configured yet. Please set DATABASE_URL on the server.',
      );
      return;
    }

    const auth = (req as AuthenticatedRequest).auth;
    if (!auth) {
      sendError(req, res, 401, 'UNAUTHENTICATED', 'Authentication is required for this endpoint.');
      return;
    }
    if (!allowedRoles.includes(auth.role)) {
      sendError(req, res, 403, 'FORBIDDEN', 'Insufficient role permissions for this action.');
      return;
    }
    next();
  };
}

export function requirePermission(permission: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const auth = (req as AuthenticatedRequest).auth;
    if (!auth) {
      sendError(req, res, 401, 'UNAUTHENTICATED', 'Authentication is required for this endpoint.');
      return;
    }
    if (!hasPermission(auth.role, permission)) {
      sendError(req, res, 403, 'FORBIDDEN', 'Insufficient permissions for this action.');
      return;
    }
    next();
  };
}
