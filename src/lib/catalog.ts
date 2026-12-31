import type { Locale, ToolRecord, ToolTier } from '../types';

export interface ToolFilterOptions {
  locale: Locale;
  category?: string;
  tier?: ToolTier | 'all';
  query?: string;
  featuredOnly?: boolean;
  popularOnly?: boolean;
  recentOnly?: boolean;
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function filterTools(tools: ToolRecord[], options: ToolFilterOptions): ToolRecord[] {
  const normalizedQuery = options.query ? normalizeSearchText(options.query) : '';

  const filtered = tools.filter((tool) => {
    if (options.category && options.category !== 'all' && tool.categorySlug !== options.category) {
      return false;
    }
    if (options.tier && options.tier !== 'all' && tool.tier !== options.tier) {
      return false;
    }
    if (options.featuredOnly && !tool.isFeatured) {
      return false;
    }
    if (options.popularOnly && !tool.isPopular) {
      return false;
    }
    if (options.recentOnly && !tool.isNew) {
      return false;
    }

    if (normalizedQuery) {
      const tr = tool.translations[options.locale];
      const otherTr = tool.translations[options.locale === 'vi' ? 'en' : 'vi'];
      const haystack = normalizeSearchText(
        [
          tool.slug,
          tool.categorySlug,
          tr.title,
          tr.shortDescription,
          ...tr.keywords,
          otherTr.title,
        ].join(' '),
      );
      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });

  if (options.recentOnly) {
    return [...filtered].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  }

  return [...filtered].sort((a, b) => {
    if (a.categorySlug === b.categorySlug) {
      return a.sortOrder - b.sortOrder;
    }
    return a.publishedAt < b.publishedAt ? 1 : -1;
  });
}

export function paginateItems<T>(items: T[], page: number, limit: number) {
  const safeLimit = Math.max(1, Math.min(limit, 100));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const safePage = Math.max(1, Math.min(page, totalPages));
  const start = (safePage - 1) * safeLimit;
  return {
    items: items.slice(start, start + safeLimit),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

export function getRelatedTools(tools: ToolRecord[], target: ToolRecord, maxCount = 3): ToolRecord[] {
  const sameCategory = tools.filter(
    (item) => item.id !== target.id && item.categorySlug === target.categorySlug,
  );
  if (sameCategory.length >= maxCount) {
    return sameCategory.slice(0, maxCount);
  }
  const fallback = tools.filter(
    (item) => item.id !== target.id && item.categorySlug !== target.categorySlug && item.isPopular,
  );
  return [...sameCategory, ...fallback].slice(0, maxCount);
}
