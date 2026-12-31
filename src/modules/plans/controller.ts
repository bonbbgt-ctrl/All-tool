import type { Request, Response } from 'express';
import type { PlansQueryInput } from '../../schemas';
import { sendSuccess } from '../shared/http';
import { getPublicPlans } from './service';

export async function listPlansController(req: Request, res: Response): Promise<void> {
  const query = (res.locals.query ?? {}) as PlansQueryInput;
  const plans = await getPublicPlans(query);
  sendSuccess(req, res, plans);
}
