import { Router, type Request } from 'express';
import { profileMeUpdateSchema } from '../../schemas';
import { writeAuditLog } from '../analytics/repository';
import {
  findProfileByIdWithSubscription,
  listActiveSessionsForUser,
  listAdminUsersDirectory,
  listRecentSecurityEventsForUser,
  updateProfileSelf,
} from '../auth/repository';
import { sendError, sendSuccess, validateBody } from '../shared/http';
import { asyncHandler } from '../shared/middleware';
import { getClientIp } from '../shared/rateLimit';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireCsrf,
  requireRole,
} from '../shared/rbac';

export const usersRouter = Router();

// GET /api/v1/users/me — current authenticated user profile + active subscription summary
usersRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const auth = (req as AuthenticatedRequest).auth!;
    const user = await findProfileByIdWithSubscription(auth.userId);
    if (!user) {
      sendError(req, res, 404, 'USER_NOT_FOUND', 'Account profile not found.');
      return;
    }
    sendSuccess(req, res, { user });
  }),
);

// PATCH /api/v1/users/me/profile — self profile update (explicitly disallows role/plan/status mutation)
usersRouter.patch(
  '/me/profile',
  requireCsrf,
  requireAuth,
  validateBody(profileMeUpdateSchema),
  asyncHandler(async (req, res) => {
    const auth = (req as AuthenticatedRequest).auth!;
    const body = res.locals.body as {
      fullName: string;
      preferredLocale: 'vi' | 'en';
      preferredTheme?: 'light' | 'dark' | 'system';
    };

    const updated = await updateProfileSelf(auth.userId, body);
    if (!updated) {
      sendError(req, res, 404, 'USER_NOT_FOUND', 'Account profile not found.');
      return;
    }

    try {
      await writeAuditLog({
        actorId: auth.userId,
        action: 'user.profile_updated',
        entityType: 'profiles',
        entityId: auth.userId,
        requestId: (req as Request & { requestId?: string }).requestId,
        ipAddress: getClientIp(req),
        userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'].slice(0, 300) : '',
        status: 'success',
        changesJson: {
          preferredLocale: body.preferredLocale,
          preferredTheme: body.preferredTheme ?? updated.preferredTheme,
        },
      });
    } catch {
      // Do not fail profile response on audit write errors.
    }

    sendSuccess(req, res, { user: updated });
  }),
);

// Backwards-compatible alias PATCH /api/v1/users/me
usersRouter.patch(
  '/me',
  requireCsrf,
  requireAuth,
  validateBody(profileMeUpdateSchema),
  asyncHandler(async (req, res) => {
    const auth = (req as AuthenticatedRequest).auth!;
    const body = res.locals.body as {
      fullName: string;
      preferredLocale: 'vi' | 'en';
      preferredTheme?: 'light' | 'dark' | 'system';
    };
    const updated = await updateProfileSelf(auth.userId, body);
    if (!updated) {
      sendError(req, res, 404, 'USER_NOT_FOUND', 'Account profile not found.');
      return;
    }
    sendSuccess(req, res, { user: updated });
  }),
);

// GET /api/v1/users/me/security — email verification, active sessions, and recent audit events
usersRouter.get(
  '/me/security',
  requireAuth,
  asyncHandler(async (req, res) => {
    const auth = (req as AuthenticatedRequest).auth!;
    const user = await findProfileByIdWithSubscription(auth.userId);
    if (!user) {
      sendError(req, res, 404, 'USER_NOT_FOUND', 'Account profile not found.');
      return;
    }
    const [sessions, recentEvents] = await Promise.all([
      listActiveSessionsForUser(auth.userId),
      listRecentSecurityEventsForUser(auth.userId),
    ]);

    sendSuccess(req, res, {
      email: user.email,
      emailVerified: user.emailVerified,
      emailVerifiedAt: user.emailVerifiedAt,
      passwordChangedAt: user.passwordChangedAt,
      lastLoginAt: user.lastLoginAt,
      activeSessionsCount: sessions.length,
      sessions: sessions.map((s) => ({
        ...s,
        isCurrent: s.id === auth.sessionId,
      })),
      recentEvents,
    });
  }),
);

// POST /api/v1/users/me/avatar — API contract reserved; file storage/processing deferred by scope
usersRouter.post('/me/avatar', requireCsrf, requireAuth, (req, res) => {
  sendError(
    req,
    res,
    501,
    'AVATAR_UPLOAD_NOT_IMPLEMENTED',
    'Avatar file storage and processing are reserved for a later phase.',
  );
});

// GET /api/v1/users — Admin / Super Admin only directory
usersRouter.get(
  '/',
  requireRole(['admin', 'super_admin']),
  asyncHandler(async (req, res) => {
    const users = await listAdminUsersDirectory(50);
    sendSuccess(req, res, { users });
  }),
);
