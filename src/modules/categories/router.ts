import { Router } from 'express';
import { slugParamSchema } from '../../schemas';
import { validateParams } from '../shared/http';
import { asyncHandler } from '../shared/middleware';
import { getCategoryController, listCategoriesController } from './controller';

export const categoriesRouter = Router();

categoriesRouter.get('/', asyncHandler(listCategoriesController));
categoriesRouter.get('/:slug', validateParams(slugParamSchema), asyncHandler(getCategoryController));
