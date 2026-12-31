import type { Request, Response } from 'express';
import type { ToolsQueryInput } from '../../schemas';
import { sendSuccess } from '../shared/http';
import { getToolDetail, getToolsList } from './service';

export async function listToolsController(req: Request, res: Response): Promise<void> {
  const query = res.locals.query as ToolsQueryInput;
  const result = await getToolsList(query);
  sendSuccess(req, res, result.items, 200, result.pagination);
}

export async function getToolController(req: Request, res: Response): Promise<void> {
  const { slug } = res.locals.params as { slug: string };
  const tool = await getToolDetail(slug);
  sendSuccess(req, res, tool);
}
