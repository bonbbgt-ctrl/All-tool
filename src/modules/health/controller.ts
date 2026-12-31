import type { Request, Response } from 'express';
import { sendSuccess } from '../shared/http';
import { getDatabaseHealth, getServiceHealth } from './service';

export function healthCheckController(req: Request, res: Response): void {
  sendSuccess(req, res, getServiceHealth());
}

export async function databaseHealthCheckController(req: Request, res: Response): Promise<void> {
  const health = await getDatabaseHealth();
  if (health.connected) {
    sendSuccess(req, res, health, 200);
    return;
  }

  res.status(503).json({
    success: false,
    error: {
      code: health.status === 'not_configured' ? 'DATABASE_NOT_CONFIGURED' : 'DATABASE_UNAVAILABLE',
      message:
        health.status === 'not_configured'
          ? 'PostgreSQL connection is not configured on this server.'
          : 'PostgreSQL database is currently unreachable.',
    },
    data: health,
    meta: {
      requestId: (req as Request & { requestId?: string }).requestId ?? '',
      timestamp: health.checkedAt,
      version: 'v1',
    },
  });
}
