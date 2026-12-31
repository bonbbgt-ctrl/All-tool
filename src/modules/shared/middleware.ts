import cors from 'cors';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ServerEnv } from './env';
import { AppError, mapDatabaseError } from './errors';
import { sendError } from './http';
import { logger } from './logger';

/**
 * Configures explicit origin-allowlisted CORS for API routes (never wildcard '*' in production).
 */
export function createCorsMiddleware(env: ServerEnv): RequestHandler {
  const allowlist = new Set(env.corsOrigins);

  return cors((req, callback) => {
    const origin = req.headers.origin;
    const baseOptions = {
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-CSRF-Token', 'X-Requested-With'],
      exposedHeaders: ['X-Request-Id'],
      credentials: true,
      maxAge: 600,
    };

    // Allow requests without an Origin header (server-to-server, curl, same-origin GET).
    if (!origin) {
      callback(null, { ...baseOptions, origin: true });
      return;
    }

    const normalized = origin.replace(/\/+$/, '');
    if (allowlist.has(normalized)) {
      callback(null, { ...baseOptions, origin: true });
      return;
    }

    // Permit true same-origin requests (e.g. POST from http://localhost:3000 to http://localhost:3000).
    try {
      const originHost = new URL(normalized).host.toLowerCase();
      const forwardedHost =
        typeof req.headers['x-forwarded-host'] === 'string'
          ? req.headers['x-forwarded-host'].split(',')[0].trim().toLowerCase()
          : '';
      const directHost =
        typeof req.headers.host === 'string' ? req.headers.host.trim().toLowerCase() : '';
      if ((forwardedHost && originHost === forwardedHost) || (directHost && originHost === directHost)) {
        callback(null, { ...baseOptions, origin: true });
        return;
      }
    } catch {
      // Fall through to strict rejection for malformed Origin headers.
    }

    callback(new AppError(403, 'CORS_ORIGIN_FORBIDDEN', 'Origin is not allowed by CORS policy.'));
  });
}

/**
 * Wraps async Express route/controller handlers so rejections reach errorHandler.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Centralized API error handler returning standardized JSON without internal stack/DB leaks.
 */
export function apiErrorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!req.path.startsWith('/api/')) {
    next(err);
    return;
  }

  const appErr =
    err instanceof AppError
      ? err
      : mapDatabaseError(err, 'An unexpected server error occurred.');

  const requestId = (req as Request & { requestId?: string }).requestId;
  const logContext: Record<string, unknown> = {
    requestId,
    method: req.method,
    path: req.path,
    status: appErr.status,
    code: appErr.code,
  };

  if (appErr.status >= 500) {
    logger.error('api_error', logContext);
  } else {
    logger.warn('api_client_error', logContext);
  }

  sendError(req, res, appErr.status, appErr.code, appErr.message, appErr.details);
}
