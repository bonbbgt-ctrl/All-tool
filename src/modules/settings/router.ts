import { Router } from 'express';
import { getDatabaseStatus } from '../../../database/client';
import { settingsUpdateSchema } from '../../schemas';
import { notImplementedHandler, sendSuccess, validateBody } from '../shared/http';
import { requireRole } from '../shared/rbac';

export const settingsRouter = Router();

settingsRouter.get('/public', (req, res) => {
  const db = getDatabaseStatus();
  sendSuccess(req, res, {
    brandName: 'ToolNova',
    defaultLocale: process.env.DEFAULT_LOCALE === 'en' ? 'en' : 'vi',
    supportedLocales: ['vi', 'en'],
    phase: 'phase-2.1-database-foundation',
    databaseMode: db.mode,
    databaseConfigured: db.configured,
  });
});

settingsRouter.patch(
  '/',
  requireRole(['admin', 'super_admin']),
  validateBody(settingsUpdateSchema),
  notImplementedHandler('System settings update'),
);
