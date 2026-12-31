import type { ToolsQueryInput } from '../../schemas';
import type { ToolRecord } from '../../types';
import { NotFoundError } from '../shared/errors';
import { findToolBySlug, listTools, type PaginatedToolsResult } from './repository';

export async function getToolsList(query: ToolsQueryInput): Promise<PaginatedToolsResult> {
  return listTools({
    page: query.page,
    limit: query.limit,
    locale: query.locale ?? 'vi',
    category: query.category,
    tier: query.tier,
    q: query.q,
    featured: query.featured === 'true',
    popular: query.popular === 'true',
    recent: query.recent === 'true',
  });
}

export async function getToolDetail(slug: string): Promise<ToolRecord> {
  const tool = await findToolBySlug(slug);
  if (!tool) {
    throw new NotFoundError('TOOL_NOT_FOUND', `Tool "${slug}" was not found.`);
  }
  return tool;
}
