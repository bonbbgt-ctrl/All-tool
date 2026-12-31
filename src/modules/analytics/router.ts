import { Router } from 'express';
import { isDatabaseConfigured } from '../../../database/client';
import { toolUsageEventSchema, type ToolUsageEventInput } from '../../schemas';
import { notImplementedHandler, sendError, sendSuccess, validateBody } from '../shared/http';
import { asyncHandler } from '../shared/middleware';
import { createRateLimiter } from '../shared/rateLimit';
import { type AuthenticatedRequest, requireCsrf, requireRole } from '../shared/rbac';
import { recordToolUsageEventWithQuota } from './repository';

export const analyticsRouter = Router();

const usageEventLimiter = createRateLimiter({
  name: 'analytics_tool_usage',
  windowMs: 60 * 1000,
  maxRequests: 60,
});

analyticsRouter.post(
  '/events',
  usageEventLimiter,
  requireCsrf,
  validateBody(toolUsageEventSchema),
  asyncHandler(async (req, res) => {
    if (!isDatabaseConfigured()) {
      sendError(
        req,
        res,
        503,
        'DATABASE_NOT_CONFIGURED',
        'Database service is not configured. Tool execution continues locally without recording server analytics.',
      );
      return;
    }

    const body = res.locals.body as ToolUsageEventInput;
    const auth = (req as AuthenticatedRequest).auth;
    const result = await recordToolUsageEventWithQuota({
      toolSlug: body.toolSlug,
      profileId: auth?.userId ?? null,
      action: body.action,
      locale: body.locale,
      status: body.status,
      durationMs: body.durationMs ?? null,
    });

    if (result.toolNotFound) {
      sendError(req, res, 404, 'TOOL_NOT_FOUND', `Tool "${body.toolSlug}" was not found.`);
      return;
    }

    if (result.quotaExceeded) {
      sendError(
        req,
        res,
        429,
        'TOOL_DAILY_LIMIT_EXCEEDED',
        'Daily usage limit reached for this tool on your current plan.',
        {
          tier: result.tier,
          usedToday: String(result.usedToday),
          dailyLimit: String(result.dailyLimit),
          remaining: '0',
        },
      );
      return;
    }

    sendSuccess(
      req,
      res,
      {
        recorded: true,
        eventId: result.eventId,
        quota: {
          tier: result.tier,
          usedToday: result.usedToday,
          dailyLimit: result.dailyLimit,
          remaining: result.remaining,
        },
      },
      201,
    );
  }),
);

analyticsRouter.get(
  '/summary',
  requireRole(['admin', 'super_admin']),
  notImplementedHandler('Analytics summary'),
);
