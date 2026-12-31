import { dbQuery } from '../../../database/client';
import type { CategoryInput } from '../../schemas';
import type { CategoryRecord } from '../../types';
import { mapDatabaseError } from '../shared/errors';

interface CategoryRow {
  id: string;
  slug: string;
  icon_name: string;
  name_vi: string;
  name_en: string;
  description_vi: string;
  description_en: string;
  sort_order: number;
  is_active: boolean;
  tool_count: string | number;
}

function mapCategoryRow(row: CategoryRow): CategoryRecord {
  return {
    id: row.id,
    slug: row.slug,
    iconName: row.icon_name,
    name: { vi: row.name_vi, en: row.name_en },
    description: { vi: row.description_vi, en: row.description_en },
    sortOrder: row.sort_order,
    toolCount: Number(row.tool_count ?? 0),
    isActive: row.is_active,
  };
}

export async function listActiveCategories(): Promise<CategoryRecord[]> {
  try {
    const result = await dbQuery<CategoryRow>(
      `SELECT
         c.id,
         c.slug,
         c.icon_name,
         c.name_vi,
         c.name_en,
         c.description_vi,
         c.description_en,
         c.sort_order,
         c.is_active,
         COUNT(t.id) AS tool_count
       FROM public.categories c
       LEFT JOIN public.tools t
         ON t.category_id = c.id
        AND t.deleted_at IS NULL
        AND t.status <> 'archived'
       WHERE c.deleted_at IS NULL
         AND c.is_active = TRUE
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.name_en ASC`,
    );
    return result.rows.map(mapCategoryRow);
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to fetch categories.');
  }
}

export async function findCategoryBySlug(slug: string): Promise<CategoryRecord | null> {
  try {
    const result = await dbQuery<CategoryRow>(
      `SELECT
         c.id,
         c.slug,
         c.icon_name,
         c.name_vi,
         c.name_en,
         c.description_vi,
         c.description_en,
         c.sort_order,
         c.is_active,
         COUNT(t.id) AS tool_count
       FROM public.categories c
       LEFT JOIN public.tools t
         ON t.category_id = c.id
        AND t.deleted_at IS NULL
        AND t.status <> 'archived'
       WHERE c.slug = $1
         AND c.deleted_at IS NULL
       GROUP BY c.id
       LIMIT 1`,
      [slug],
    );
    const row = result.rows[0];
    return row ? mapCategoryRow(row) : null;
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to fetch category.');
  }
}

export async function createCategory(input: CategoryInput): Promise<CategoryRecord> {
  try {
    const result = await dbQuery<CategoryRow>(
      `INSERT INTO public.categories (
         slug, icon_name, name_vi, name_en, description_vi, description_en,
         sort_order, is_active
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, slug, icon_name, name_vi, name_en, description_vi, description_en,
                 sort_order, is_active, 0 AS tool_count`,
      [
        input.slug,
        input.iconName,
        input.nameVi,
        input.nameEn,
        input.descriptionVi,
        input.descriptionEn,
        input.sortOrder,
        input.isActive,
      ],
    );
    return mapCategoryRow(result.rows[0]);
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to create category.');
  }
}

export async function updateCategoryById(
  id: string,
  patch: Partial<Pick<CategoryInput, 'nameVi' | 'nameEn' | 'descriptionVi' | 'descriptionEn' | 'sortOrder' | 'isActive'>>,
): Promise<CategoryRecord | null> {
  try {
    const result = await dbQuery<CategoryRow>(
      `UPDATE public.categories
       SET name_vi = COALESCE($2, name_vi),
           name_en = COALESCE($3, name_en),
           description_vi = COALESCE($4, description_vi),
           description_en = COALESCE($5, description_en),
           sort_order = COALESCE($6, sort_order),
           is_active = COALESCE($7, is_active)
       WHERE id = $1
         AND deleted_at IS NULL
       RETURNING id, slug, icon_name, name_vi, name_en, description_vi, description_en,
                 sort_order, is_active, 0 AS tool_count`,
      [
        id,
        patch.nameVi ?? null,
        patch.nameEn ?? null,
        patch.descriptionVi ?? null,
        patch.descriptionEn ?? null,
        patch.sortOrder ?? null,
        patch.isActive ?? null,
      ],
    );
    return result.rows[0] ? mapCategoryRow(result.rows[0]) : null;
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to update category.');
  }
}

export async function softDeleteCategoryById(id: string): Promise<boolean> {
  try {
    const result = await dbQuery<{ id: string }>(
      `UPDATE public.categories
       SET deleted_at = NOW(), is_active = FALSE
       WHERE id = $1
         AND deleted_at IS NULL
       RETURNING id`,
      [id],
    );
    return (result.rowCount ?? 0) > 0;
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to delete category.');
  }
}
