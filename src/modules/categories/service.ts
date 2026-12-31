import type { CategoryRecord } from '../../types';
import { NotFoundError } from '../shared/errors';
import { findCategoryBySlug, listActiveCategories } from './repository';

export async function getCategories(): Promise<CategoryRecord[]> {
  return listActiveCategories();
}

export async function getCategoryDetail(slug: string): Promise<CategoryRecord> {
  const category = await findCategoryBySlug(slug);
  if (!category) {
    throw new NotFoundError('CATEGORY_NOT_FOUND', `Category "${slug}" was not found.`);
  }
  return category;
}
