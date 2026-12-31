import type { Request, Response } from 'express';
import { sendSuccess } from '../shared/http';
import { getCategories, getCategoryDetail } from './service';

export async function listCategoriesController(req: Request, res: Response): Promise<void> {
  const categories = await getCategories();
  sendSuccess(req, res, categories);
}

export async function getCategoryController(req: Request, res: Response): Promise<void> {
  const { slug } = res.locals.params as { slug: string };
  const category = await getCategoryDetail(slug);
  sendSuccess(req, res, category);
}
