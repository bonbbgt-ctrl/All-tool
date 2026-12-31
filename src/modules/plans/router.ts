import { Router } from 'express';
import { plansQuerySchema } from '../../schemas';
import { validateQuery } from '../shared/http';
import { asyncHandler } from '../shared/middleware';
import { listPlansController } from './controller';

export const plansRouter = Router();

plansRouter.get('/', validateQuery(plansQuerySchema), asyncHandler(listPlansController));
