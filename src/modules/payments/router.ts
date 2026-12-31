import { Router } from 'express';
import { notImplementedHandler } from '../shared/http';
import { requireRole } from '../shared/rbac';

export const paymentsRouter = Router();

paymentsRouter.post(
  '/checkout',
  requireRole(['user', 'admin', 'super_admin']),
  notImplementedHandler('Payments checkout'),
);
paymentsRouter.post('/webhooks/provider', notImplementedHandler('Payments webhook'));
