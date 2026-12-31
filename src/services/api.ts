import type { ApiResponse, BlogPostRecord, CategoryRecord, ToolRecord } from '../types';

const API_BASE = '/api/v1';

async function fetchJson<T>(url: string, init?: RequestInit): Promise<ApiResponse<T>> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  return (await response.json()) as ApiResponse<T>;
}

export const toolNovaApi = {
  getCategories: () => fetchJson<CategoryRecord[]>(`${API_BASE}/categories`),
  getTools: (params?: {
    locale?: string;
    category?: string;
    tier?: string;
    q?: string;
    featured?: boolean;
    popular?: boolean;
    recent?: boolean;
    page?: number;
    limit?: number;
  }) => {
    const search = new URLSearchParams();
    if (params?.locale) search.set('locale', params.locale);
    if (params?.category && params.category !== 'all') search.set('category', params.category);
    if (params?.tier && params.tier !== 'all') search.set('tier', params.tier);
    if (params?.q) search.set('q', params.q);
    if (params?.featured) search.set('featured', 'true');
    if (params?.popular) search.set('popular', 'true');
    if (params?.recent) search.set('recent', 'true');
    if (params?.page) search.set('page', String(params.page));
    if (params?.limit) search.set('limit', String(params.limit));
    const qs = search.toString();
    return fetchJson<ToolRecord[]>(`${API_BASE}/tools${qs ? `?${qs}` : ''}`);
  },
  getToolBySlug: (slug: string) =>
    fetchJson<ToolRecord>(`${API_BASE}/tools/${encodeURIComponent(slug)}`),
  getBlogPosts: () => fetchJson<BlogPostRecord[]>(`${API_BASE}/content/blog`),
  getBlogPostBySlug: (slug: string) =>
    fetchJson<BlogPostRecord>(`${API_BASE}/content/blog/${encodeURIComponent(slug)}`),
  getPublicSettings: () =>
    fetchJson<{
      brandName: string;
      defaultLocale: string;
      supportedLocales: string[];
      phase: string;
      databaseMode: string;
    }>(`${API_BASE}/settings/public`),
};
