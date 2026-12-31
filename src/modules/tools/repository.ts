import { dbQuery, withTransaction } from '../../../database/client';
import type { ToolInput } from '../../schemas';
import type { Locale, ToolRecord, ToolStatus, ToolTier, ToolTranslation } from '../../types';
import { mapDatabaseError } from '../shared/errors';

export interface ToolsListParams {
  page: number;
  limit: number;
  locale?: Locale;
  category?: string;
  tier?: ToolTier;
  q?: string;
  featured?: boolean;
  popular?: boolean;
  recent?: boolean;
}

export interface PaginatedToolsResult {
  items: ToolRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface ToolRow {
  id: string;
  category_id: string;
  category_slug: string;
  slug: string;
  icon_name: string;
  tier: ToolTier;
  status: ToolStatus;
  is_featured: boolean;
  is_popular: boolean;
  is_new: boolean;
  usage_label_vi: string | null;
  usage_label_en: string | null;
  published_at: Date | string | null;
  sort_order: number;
  free_daily_limit: number | null;
  pro_daily_limit: number | null;
}

interface ToolTranslationRow {
  tool_id: string;
  locale: Locale;
  title: string;
  short_description: string;
  overview: string;
  meta_title: string | null;
  meta_description: string | null;
  keywords: string[] | null;
  capabilities: string[] | null;
  input_label: string | null;
  output_label: string | null;
}

function emptyTranslation(locale: Locale): ToolTranslation {
  return {
    locale,
    title: '',
    shortDescription: '',
    overview: '',
    metaTitle: '',
    metaDescription: '',
    keywords: [],
    capabilities: [],
    inputLabel: '',
    outputLabel: '',
  };
}

function mapToolTranslationRow(row: ToolTranslationRow): ToolTranslation {
  return {
    locale: row.locale,
    title: row.title,
    shortDescription: row.short_description,
    overview: row.overview,
    metaTitle: row.meta_title ?? row.title,
    metaDescription: row.meta_description ?? row.short_description,
    keywords: Array.isArray(row.keywords) ? row.keywords : [],
    capabilities: Array.isArray(row.capabilities) ? row.capabilities : [],
    inputLabel: row.input_label ?? '',
    outputLabel: row.output_label ?? '',
  };
}

function formatPublishedDate(value: Date | string | null): string {
  if (!value) {
    return '';
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return date.toISOString().slice(0, 10);
}

async function attachTranslations(rows: ToolRow[]): Promise<ToolRecord[]> {
  if (rows.length === 0) {
    return [];
  }

  const toolIds = rows.map((row) => row.id);
  const trResult = await dbQuery<ToolTranslationRow>(
    `SELECT
       tool_id, locale, title, short_description, overview,
       meta_title, meta_description, keywords, capabilities, input_label, output_label
     FROM public.tool_translations
     WHERE tool_id = ANY($1::uuid[])`,
    [toolIds],
  );

  const trMap = new Map<string, Record<Locale, ToolTranslation>>();
  for (const row of trResult.rows) {
    const existing = trMap.get(row.tool_id) ?? {
      vi: emptyTranslation('vi'),
      en: emptyTranslation('en'),
    };
    existing[row.locale] = mapToolTranslationRow(row);
    trMap.set(row.tool_id, existing);
  }

  return rows.map((row) => {
    const translations = trMap.get(row.id) ?? {
      vi: emptyTranslation('vi'),
      en: emptyTranslation('en'),
    };
    return {
      id: row.id,
      categoryId: row.category_id,
      categorySlug: row.category_slug,
      slug: row.slug,
      iconName: row.icon_name,
      tier: row.tier,
      status: row.status,
      isFeatured: row.is_featured,
      isPopular: row.is_popular,
      isNew: row.is_new,
      usageLabel: {
        vi: row.usage_label_vi ?? 'Dự kiến',
        en: row.usage_label_en ?? 'Planned',
      },
      publishedAt: formatPublishedDate(row.published_at),
      sortOrder: row.sort_order,
      freeDailyLimit: row.free_daily_limit,
      proDailyLimit: row.pro_daily_limit,
      translations,
    };
  });
}

export async function listTools(params: ToolsListParams): Promise<PaginatedToolsResult> {
  try {
    const conditions: string[] = ['t.deleted_at IS NULL', 'c.deleted_at IS NULL', "t.status <> 'archived'"];
    const values: unknown[] = [];

    if (params.category) {
      values.push(params.category);
      conditions.push(`c.slug = $${values.length}`);
    }
    if (params.tier) {
      values.push(params.tier);
      conditions.push(`t.tier = $${values.length}`);
    }
    if (params.featured) {
      conditions.push('t.is_featured = TRUE');
    }
    if (params.popular) {
      conditions.push('t.is_popular = TRUE');
    }
    if (params.recent) {
      conditions.push('t.is_new = TRUE');
    }
    if (params.q && params.q.trim().length > 0) {
      values.push(`%${params.q.trim()}%`);
      const idx = values.length;
      conditions.push(
        `EXISTS (
           SELECT 1 FROM public.tool_translations tt
           WHERE tt.tool_id = t.id
             AND (
               tt.title ILIKE $${idx}
               OR tt.short_description ILIKE $${idx}
               OR t.slug ILIKE $${idx}
               OR tt.keywords::text ILIKE $${idx}
             )
         )`,
      );
    }

    const whereClause = conditions.join(' AND ');

    const countResult = await dbQuery<{ total: string | number }>(
      `SELECT COUNT(*)::int AS total
       FROM public.tools t
       INNER JOIN public.categories c ON c.id = t.category_id
       WHERE ${whereClause}`,
      values,
    );
    const total = Number(countResult.rows[0]?.total ?? 0);
    const totalPages = Math.max(1, Math.ceil(total / params.limit));
    const offset = (params.page - 1) * params.limit;

    const orderBy = params.recent
      ? 't.published_at DESC NULLS LAST, t.sort_order ASC'
      : 'c.sort_order ASC, t.sort_order ASC, t.slug ASC';

    const pageValues = [...values, params.limit, offset];
    const limitIdx = pageValues.length - 1;
    const offsetIdx = pageValues.length;

    const rowsResult = await dbQuery<ToolRow>(
      `SELECT
         t.id, t.category_id, c.slug AS category_slug, t.slug, t.icon_name,
         t.tier, t.status, t.is_featured, t.is_popular, t.is_new,
         t.usage_label_vi, t.usage_label_en, t.published_at, t.sort_order,
         t.free_daily_limit, t.pro_daily_limit
       FROM public.tools t
       INNER JOIN public.categories c ON c.id = t.category_id
       WHERE ${whereClause}
       ORDER BY ${orderBy}
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      pageValues,
    );

    const items = await attachTranslations(rowsResult.rows);

    return {
      items,
      pagination: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages,
      },
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to fetch tools.');
  }
}

export async function findToolBySlug(slug: string): Promise<ToolRecord | null> {
  try {
    const result = await dbQuery<ToolRow>(
      `SELECT
         t.id, t.category_id, c.slug AS category_slug, t.slug, t.icon_name,
         t.tier, t.status, t.is_featured, t.is_popular, t.is_new,
         t.usage_label_vi, t.usage_label_en, t.published_at, t.sort_order,
         t.free_daily_limit, t.pro_daily_limit
       FROM public.tools t
       INNER JOIN public.categories c ON c.id = t.category_id
       WHERE t.slug = $1
         AND t.deleted_at IS NULL
         AND c.deleted_at IS NULL
       LIMIT 1`,
      [slug],
    );
    if (result.rows.length === 0) {
      return null;
    }
    const [tool] = await attachTranslations(result.rows);
    return tool ?? null;
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to fetch tool.');
  }
}

export async function createTool(input: ToolInput): Promise<ToolRecord> {
  try {
    const createdSlug = await withTransaction(async (tx) => {
      const toolRes = await tx.query<{ id: string; slug: string }>(
        `INSERT INTO public.tools (
           category_id, slug, icon_name, tier, status,
           is_featured, is_popular, is_new, usage_label_vi, usage_label_en,
           sort_order, published_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
         RETURNING id, slug`,
        [
          input.categoryId,
          input.slug,
          input.iconName,
          input.tier,
          input.status,
          input.isFeatured,
          input.isPopular,
          input.isNew,
          input.usageLabelVi ?? null,
          input.usageLabelEn ?? null,
          input.sortOrder,
        ],
      );

      const toolId = toolRes.rows[0].id;
      for (const tr of input.translations) {
        await tx.query(
          `INSERT INTO public.tool_translations (
             tool_id, locale, title, short_description, overview,
             meta_title, meta_description, keywords, capabilities, input_label, output_label
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb, $10, $11)`,
          [
            toolId,
            tr.locale,
            tr.title,
            tr.shortDescription,
            tr.overview,
            tr.metaTitle ?? null,
            tr.metaDescription ?? null,
            JSON.stringify(tr.keywords),
            JSON.stringify(tr.capabilities),
            tr.inputLabel ?? null,
            tr.outputLabel ?? null,
          ],
        );
      }

      return toolRes.rows[0].slug;
    });

    const created = await findToolBySlug(createdSlug);
    if (!created) {
      throw new Error('Created tool could not be reloaded.');
    }
    return created;
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to create tool.');
  }
}

export async function updateToolStatusBySlug(slug: string, status: ToolStatus): Promise<boolean> {
  try {
    const result = await dbQuery<{ id: string }>(
      `UPDATE public.tools
       SET status = $2
       WHERE slug = $1
         AND deleted_at IS NULL
       RETURNING id`,
      [slug, status],
    );
    return (result.rowCount ?? 0) > 0;
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to update tool status.');
  }
}

export async function softDeleteToolBySlug(slug: string): Promise<boolean> {
  try {
    const result = await dbQuery<{ id: string }>(
      `UPDATE public.tools
       SET deleted_at = NOW(), status = 'archived'
       WHERE slug = $1
         AND deleted_at IS NULL
       RETURNING id`,
      [slug],
    );
    return (result.rowCount ?? 0) > 0;
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to delete tool.');
  }
}
