import { Router, type Request } from 'express';
import { isDatabaseConfigured } from '../../../database/client';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '../../schemas';
import {
  CSRF_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  clearAuthCookies,
  readCookieValue,
  setCsrfCookie,
  setSessionCookies,
} from '../shared/cookies';
import { createCsrfToken, verifyCsrfTokenFormat } from '../shared/crypto';
import { loadServerEnv } from '../shared/env';
import { DatabaseNotConfiguredError } from '../shared/errors';
import { sendError, sendSuccess, validateBody } from '../shared/http';
import { isEmailConfigured } from '../shared/mail';
import { asyncHandler } from '../shared/middleware';
import { createRateLimiter, getClientIp } from '../shared/rateLimit';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireCsrf,
} from '../shared/rbac';
import { findProfileByIdWithSubscription } from './repository';
import {
  changeUserPassword,
  loginUser,
  logoutSession,
  refreshSession,
  registerUser,
  requestPasswordReset,
  resendVerificationEmail,
  resetPasswordWithToken,
  verifyEmailWithToken,
} from './service';

export const authRouter = Router();

const loginLimiter = createRateLimiter({
  name: 'auth_login',
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
});

const registerLimiter = createRateLimiter({
  name: 'auth_register',
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
});

const forgotLimiter = createRateLimiter({
  name: 'auth_forgot',
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
});

const tokenActionLimiter = createRateLimiter({
  name: 'auth_token_action',
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
});

const refreshLimiter = createRateLimiter({
  name: 'auth_refresh',
  windowMs: 15 * 60 * 1000,
  maxRequests: 20,
});

function buildRequestMeta(req: Request) {
  return {
    requestId: (req as Request & { requestId?: string }).requestId,
    ipAddress: getClientIp(req),
    userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'].slice(0, 300) : '',
  };
}

function assertDatabaseConfigured(): void {
  if (!isDatabaseConfigured()) {
    throw new DatabaseNotConfiguredError();
  }
}

// GET /api/v1/auth/session — issues HMAC CSRF token cookie and returns current server-verified session.
authRouter.get(
  '/session',
  asyncHandler(async (req, res) => {
    const env = loadServerEnv();
    let csrfToken = readCookieValue(req, CSRF_COOKIE_NAME);
    if (!csrfToken || !verifyCsrfTokenFormat(csrfToken, env.sessionSecret)) {
      csrfToken = createCsrfToken(env.sessionSecret);
      setCsrfCookie(req, res, csrfToken);
    }

    const dbConfigured = isDatabaseConfigured();
    const emailConfigured = isEmailConfigured();

    if (!dbConfigured) {
      sendSuccess(req, res, {
        authenticated: false,
        user: null,
        csrfToken,
        databaseConfigured: false,
        emailConfigured,
      });
      return;
    }

    const auth = (req as AuthenticatedRequest).auth;
    if (!auth) {
      sendSuccess(req, res, {
        authenticated: false,
        user: null,
        csrfToken,
        databaseConfigured: true,
        emailConfigured,
      });
      return;
    }

    const user = await findProfileByIdWithSubscription(auth.userId);
    if (!user) {
      clearAuthCookies(req, res);
      sendSuccess(req, res, {
        authenticated: false,
        user: null,
        csrfToken,
        databaseConfigured: true,
        emailConfigured,
      });
      return;
    }

    sendSuccess(req, res, {
      authenticated: true,
      user,
      csrfToken,
      databaseConfigured: true,
      emailConfigured,
    });
  }),
);

// POST /api/v1/auth/register
authRouter.post(
  '/register',
  registerLimiter,
  requireCsrf,
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    assertDatabaseConfigured();
    const body = res.locals.body as {
      fullName: string;
      email: string;
      password: string;
      preferredLocale?: 'vi' | 'en';
    };
    const result = await registerUser(body, buildRequestMeta(req));
    sendSuccess(
      req,
      res,
      {
        user: result.user,
        emailVerificationSent: result.emailVerification.sent,
        emailConfigured: result.emailVerification.configured,
        ...(result.emailVerification.reason ? { emailStatus: result.emailVerification.reason } : {}),
      },
      201,
    );
  }),
);

// POST /api/v1/auth/login
authRouter.post(
  '/login',
  loginLimiter,
  requireCsrf,
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    assertDatabaseConfigured();
    const body = res.locals.body as {
      email: string;
      password: string;
      rememberMe?: boolean;
    };
    const { user, tokens } = await loginUser(body, buildRequestMeta(req));
    setSessionCookies(req, res, tokens);

    // Rotate CSRF token on login to prevent session fixation.
    const env = loadServerEnv();
    const csrfToken = createCsrfToken(env.sessionSecret);
    setCsrfCookie(req, res, csrfToken);

    sendSuccess(req, res, {
      user,
      csrfToken,
      emailVerificationRequired: !user.emailVerified,
    });
  }),
);

// POST /api/v1/auth/logout
authRouter.post(
  '/logout',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const auth = (req as AuthenticatedRequest).auth;
    if (isDatabaseConfigured()) {
      await logoutSession(auth?.sessionId, auth?.userId, buildRequestMeta(req));
    }
    clearAuthCookies(req, res);
    sendSuccess(req, res, { loggedOut: true });
  }),
);

// POST /api/v1/auth/refresh
authRouter.post(
  '/refresh',
  refreshLimiter,
  requireCsrf,
  asyncHandler(async (req, res) => {
    assertDatabaseConfigured();
    const rawRefresh = readCookieValue(req, REFRESH_COOKIE_NAME);
    if (!rawRefresh) {
      clearAuthCookies(req, res);
      sendError(req, res, 401, 'MISSING_REFRESH_TOKEN', 'No refresh token cookie provided.');
      return;
    }

    const { user, tokens } = await refreshSession(rawRefresh, buildRequestMeta(req));
    setSessionCookies(req, res, tokens);
    sendSuccess(req, res, { refreshed: true, user });
  }),
);

// POST /api/v1/auth/verify-email
authRouter.post(
  '/verify-email',
  tokenActionLimiter,
  requireCsrf,
  validateBody(verifyEmailSchema),
  asyncHandler(async (req, res) => {
    assertDatabaseConfigured();
    const body = res.locals.body as { token: string };
    const result = await verifyEmailWithToken(body.token, buildRequestMeta(req));
    sendSuccess(req, res, { verified: true, email: result.email });
  }),
);

// POST /api/v1/auth/resend-verification (requires signed-in session)
authRouter.post(
  '/resend-verification',
  tokenActionLimiter,
  requireCsrf,
  requireAuth,
  asyncHandler(async (req, res) => {
    const auth = (req as AuthenticatedRequest).auth!;
    const result = await resendVerificationEmail(auth.userId, buildRequestMeta(req));
    sendSuccess(req, res, {
      alreadyVerified: result.alreadyVerified,
      emailSent: result.emailDispatch?.sent ?? false,
      emailConfigured: result.emailDispatch?.configured ?? isEmailConfigured(),
      ...(result.emailDispatch?.reason ? { emailStatus: result.emailDispatch.reason } : {}),
    });
  }),
);

// POST /api/v1/auth/forgot-password
authRouter.post(
  '/forgot-password',
  forgotLimiter,
  requireCsrf,
  validateBody(forgotPasswordSchema),
  asyncHandler(async (req, res) => {
    assertDatabaseConfigured();
    const body = res.locals.body as { email: string };
    const result = await requestPasswordReset(body.email, buildRequestMeta(req));
    const configured = isEmailConfigured();
    sendSuccess(req, res, {
      accepted: true,
      emailConfigured: configured,
      emailSent: result.emailDispatch?.sent ?? false,
      ...(configured ? {} : { emailStatus: 'EMAIL_NOT_CONFIGURED' }),
    });
  }),
);

// POST /api/v1/auth/reset-password
authRouter.post(
  '/reset-password',
  tokenActionLimiter,
  requireCsrf,
  validateBody(resetPasswordSchema),
  asyncHandler(async (req, res) => {
    assertDatabaseConfigured();
    const body = res.locals.body as { token: string; newPassword: string };
    const result = await resetPasswordWithToken(body.token, body.newPassword, buildRequestMeta(req));
    clearAuthCookies(req, res);
    sendSuccess(req, res, {
      passwordReset: true,
      emailAlertSent: result.emailAlert.sent,
    });
  }),
);

// POST /api/v1/auth/change-password
authRouter.post(
  '/change-password',
  tokenActionLimiter,
  requireCsrf,
  requireAuth,
  validateBody(changePasswordSchema),
  asyncHandler(async (req, res) => {
    const auth = (req as AuthenticatedRequest).auth!;
    const body = res.locals.body as { currentPassword: string; newPassword: string };
    const result = await changeUserPassword(
      auth.userId,
      auth.sessionId,
      body.currentPassword,
      body.newPassword,
      buildRequestMeta(req),
    );
    sendSuccess(req, res, {
      passwordChanged: true,
      emailAlertSent: result.emailAlert.sent,
      emailConfigured: result.emailAlert.configured,
    });
  }),
);
