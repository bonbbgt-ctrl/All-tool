import { Router } from 'express';
import { asyncHandler } from '../shared/middleware';
import { databaseHealthCheckController, healthCheckController } from './controller';

export const healthRouter = Router();

healthRouter.get('/', healthCheckController);
healthRouter.get('/database', asyncHandler(databaseHealthCheckController));
