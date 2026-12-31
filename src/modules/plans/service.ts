import type { PlansQueryInput } from '../../schemas';
import { listPlans, type PlanRecord } from './repository';

export async function getPublicPlans(query: PlansQueryInput = {}): Promise<PlanRecord[]> {
  return listPlans({
    includeInactive: query.includeInactive === 'true',
  });
}
