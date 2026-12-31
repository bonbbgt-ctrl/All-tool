import { Router } from 'express';
import { slugParamSchema, toolsQuerySchema } from '../../schemas';
import { validateParams, validateQuery } from '../shared/http';
import { asyncHandler } from '../shared/middleware';
import { getToolController, listToolsController } from './controller';

export const toolsRouter = Router();

toolsRouter.get('/', validateQuery(toolsQuerySchema), asyncHandler(listToolsController));
toolsRouter.get('/:slug', validateParams(slugParamSchema), asyncHandler(getToolController));
