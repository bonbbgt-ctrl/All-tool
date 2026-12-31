import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import type { ZodTypeAny } from 'zod';
import type { ApiMeta } from '../../types';

export function buildMeta(req: Request, pagination?: ApiMeta['pagination']): ApiMeta {
  const existingId = (req as Request & { requestId?: string }).requestId;
  return {
    requestId: existingId ?? crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    version: 'v1',
    ...(pagination ? { pagination } : {}),
  };
}

export function sendSuccess<T>(
  req: Request,
  res: Response,
  data: T,
  status = 200,
  pagination?: ApiMeta['pagination'],
): void {
  res.status(status).json({
    success: true,
    data,
    meta: buildMeta(req, pagination),
  });
}

export function sendError(
  req: Request,
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: Record<string, string[] | string>,
): void {
  res.status(status).json({
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
    meta: buildMeta(req),
  });
}

export function validateQuery(schema: ZodTypeAny) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      sendError(req, res, 400, 'VALIDATION_ERROR', 'Invalid query parameters', {
        fields: parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
      });
      return;
    }
    res.locals.query = parsed.data;
    next();
  };
}

export function validateParams(schema: ZodTypeAny) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.params);
    if (!parsed.success) {
      sendError(req, res, 400, 'VALIDATION_ERROR', 'Invalid route parameters', {
        fields: parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
      });
      return;
    }
    res.locals.params = parsed.data;
    next();
  };
}

export function validateBody(schema: ZodTypeAny) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      sendError(req, res, 400, 'VALIDATION_ERROR', 'Invalid request payload', {
        fields: parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
      });
      return;
    }
    res.locals.body = parsed.data;
    next();
  };
}

export function notImplementedHandler(moduleName: string) {
  return (req: Request, res: Response): void => {
    sendError(
      req,
      res,
      501,
      'NOT_IMPLEMENTED_PHASE_1',
      `${moduleName} business logic is intentionally deferred beyond Phase 1 foundation.`,
    );
  };
}
