import { Router } from 'express';
import { plansQuerySchema } from '../../schemas';
import { listPlansController } from '../plans/controller';
import { notImplementedHandler, validateQuery } from '../shared/http';
import { asyncHandler } from '../shared/middleware';
import { requireRole } from '../shared/rbac';

export const subscriptionsRouter = Router();

subscriptionsRouter.get('/plans', validateQuery(plansQuerySchema), asyncHandler(listPlansController));

subscriptionsRouter.get(
  '/current',
  requireRole(['user', 'editor', 'admin', 'super_admin']),
  notImplementedHandler('Subscription lookup'),
);
