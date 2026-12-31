import { Router } from 'express';
import { adminRouter } from './admin/router';
import { analyticsRouter } from './analytics/router';
import { authRouter } from './auth/router';
import { categoriesRouter } from './categories/router';
import { contentRouter } from './content/router';
import { healthRouter } from './health/router';
import { paymentsRouter } from './payments/router';
import { plansRouter } from './plans/router';
import { settingsRouter } from './settings/router';
import { sendError } from './shared/http';
import { attachSessionIfPresent } from './shared/rbac';
import { subscriptionsRouter } from './subscriptions/router';
import { toolsRouter } from './tools/router';
import { usersRouter } from './users/router';

export function createApiV1Router(): Router {
  const api = Router();

  api.use(attachSessionIfPresent);

  api.use('/health', healthRouter);
  api.use('/categories', categoriesRouter);
  api.use('/tools', toolsRouter);
  api.use('/plans', plansRouter);

  // Active modular routers (Auth & Users live in Phase 2.2)
  api.use('/auth', authRouter);
  api.use('/users', usersRouter);
  api.use('/content', contentRouter);
  api.use('/subscriptions', subscriptionsRouter);
  api.use('/payments', paymentsRouter);
  api.use('/analytics', analyticsRouter);
  api.use('/admin', adminRouter);
  api.use('/settings', settingsRouter);

  api.use((req, res) => {
    sendError(req, res, 404, 'API_ROUTE_NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found.`);
  });

  return api;
}
