import { dbQuery, isDatabaseConfigured } from '../../../database/client';
import { DEMO_BLOG_POSTS, DEMO_CATEGORIES, DEMO_TOOLS } from '../../data/demoCatalog';
import { logger } from '../shared/logger';

export interface SeoSitemapData {
  baseUrl: string;
  sitemapEnabled: boolean;
  categorySlugs: string[];
  toolSlugs: string[];
  blogPosts: Array<{ slug: string; locale: 'vi' | 'en'; updatedAt?: string }>;
}

export interface SeoRobotsOptions {
  baseUrl: string;
  robotsAllowIndex: boolean;
  sitemapEnabled: boolean;
  customNote?: string;
}

const STATIC_PUBLIC_ROUTES = [
  '',
  '/tools',
  '/pricing',
  '/blog',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
];

const RESERVED_HIDDEN_SEGMENTS = ['/thuybgt', '/admin'];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeBaseUrl(raw: string | undefined, fallback: string): string {
  const candidate = (raw ?? '').trim();
  if (!candidate) {
    return fallback.replace(/\/+$/, '');
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
    }
  } catch {
    // Fall back to configured APP_URL
  }
  return fallback.replace(/\/+$/, '');
}

/**
 * Strips newlines, crawler directives, and any accidental mention of the admin path
 * from admin-editable SEO notes so robots.txt cannot be poisoned or leak hidden routes.
 */
export function sanitizeRobotsComment(note: string | undefined): string | null {
  if (!note) return null;
  const singleLine = note.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 240);
  if (!singleLine) return null;
  const lower = singleLine.toLowerCase();
  if (RESERVED_HIDDEN_SEGMENTS.some((seg) => lower.includes(seg.slice(1)))) {
    return null;
  }
  return `# ${singleLine}`;
}

export function buildRobotsTxt(options: SeoRobotsOptions): string {
  const baseUrl = normalizeBaseUrl(options.baseUrl, options.baseUrl);
  const lines: string[] = [];
  const safeComment = sanitizeRobotsComment(options.customNote);
  if (safeComment) {
    lines.push(safeComment, '');
  }

  lines.push('User-agent: *');
  if (options.robotsAllowIndex) {
    lines.push(
      'Allow: /',
      'Disallow: /api/',
      'Disallow: /vi/dashboard',
      'Disallow: /en/dashboard',
      'Disallow: /vi/profile',
      'Disallow: /en/profile',
      'Disallow: /vi/settings',
      'Disallow: /en/settings',
      'Disallow: /vi/verify-email',
      'Disallow: /en/verify-email',
      'Disallow: /vi/reset-password',
      'Disallow: /en/reset-password',
    );
  } else {
    // Global noindex mode requested via Admin CMS -> system_settings
    lines.push('Disallow: /');
  }

  // Never include hidden admin path in robots.txt (avoid disclosing it);
  // /thuybgt is always protected by X-Robots-Tag: noindex, nofollow, noarchive + meta robots.
  if (options.sitemapEnabled && options.robotsAllowIndex) {
    lines.push('', `Sitemap: ${baseUrl}/sitemap.xml`);
  }

  return lines.join('\n');
}

function isSafeSitemapSlug(slug: string): boolean {
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) return false;
  return !RESERVED_HIDDEN_SEGMENTS.some((seg) => slug.includes(seg.slice(1)));
}

export function buildSitemapXmlFromData(data: SeoSitemapData): string {
  const baseUrl = normalizeBaseUrl(data.baseUrl, data.baseUrl);
  const urls: string[] = [];

  const addBilingualRoute = (route: string, priority: string) => {
    const viUrl = escapeXml(`${baseUrl}/vi${route}`);
    const enUrl = escapeXml(`${baseUrl}/en${route}`);
    for (const locale of ['vi', 'en'] as const) {
      const loc = locale === 'vi' ? viUrl : enUrl;
      urls.push(`  <url>
    <loc>${loc}</loc>
    <xhtml:link rel="alternate" hreflang="vi" href="${viUrl}" />
    <xhtml:link rel="alternate" hreflang="en" href="${enUrl}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${viUrl}" />
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>
  </url>`);
    }
  };

  for (const route of STATIC_PUBLIC_ROUTES) {
    addBilingualRoute(route, route === '' ? '1.0' : route === '/tools' ? '0.9' : '0.7');
  }
  for (const slug of data.categorySlugs.filter(isSafeSitemapSlug)) {
    addBilingualRoute(`/categories/${slug}`, '0.7');
  }
  for (const slug of data.toolSlugs.filter(isSafeSitemapSlug)) {
    addBilingualRoute(`/tools/${slug}`, '0.7');
  }

  // Only published, indexable blog posts appear here (one entry per post locale).
  for (const post of data.blogPosts) {
    if (!isSafeSitemapSlug(post.slug)) continue;
    const loc = escapeXml(`${baseUrl}/${post.locale}/blog/${post.slug}`);
    const lastmod =
      post.updatedAt && /^\d{4}-\d{2}-\d{2}/.test(post.updatedAt)
        ? `\n    <lastmod>${escapeXml(post.updatedAt.slice(0, 10))}</lastmod>`
        : '';
    urls.push(`  <url>
    <loc>${loc}</loc>${lastmod}
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
  </url>`);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>`;
}

interface SeoSnapshot {
  fetchedAt: number;
  source: 'database' | 'static-fallback';
  robotsAllowIndex: boolean;
  sitemapEnabled: boolean;
  baseUrl: string;
  customNote: string;
  sitemapData: SeoSitemapData;
}

const SEO_CACHE_TTL_MS = 60_000;
let cachedSnapshot: SeoSnapshot | null = null;

export function invalidateSeoCache(): void {
  cachedSnapshot = null;
}

function buildStaticFallbackSnapshot(appUrl: string): SeoSnapshot {
  const baseUrl = normalizeBaseUrl(appUrl, appUrl);
  return {
    fetchedAt: Date.now(),
    source: 'static-fallback',
    robotsAllowIndex: true,
    sitemapEnabled: true,
    baseUrl,
    customNote: '',
    sitemapData: {
      baseUrl,
      sitemapEnabled: true,
      categorySlugs: DEMO_CATEGORIES.map((c) => c.slug),
      toolSlugs: DEMO_TOOLS.map((t) => t.slug),
      blogPosts: DEMO_BLOG_POSTS.flatMap((p) => [
        { slug: p.slug, locale: 'vi' as const },
        { slug: p.slug, locale: 'en' as const },
      ]),
    },
  };
}

function parseBoolSetting(val: unknown, fallback: boolean): boolean {
  if (typeof val === 'boolean') return val;
  if (val === 'true') return true;
  if (val === 'false') return false;
  return fallback;
}

export async function loadSeoSnapshot(appUrl: string): Promise<SeoSnapshot> {
  if (cachedSnapshot && Date.now() - cachedSnapshot.fetchedAt < SEO_CACHE_TTL_MS) {
    return cachedSnapshot;
  }

  if (!isDatabaseConfigured()) {
    return buildStaticFallbackSnapshot(appUrl);
  }

  try {
    const [settingsRes, catsRes, toolsRes, blogRes] = await Promise.all([
      dbQuery<{ setting_key: string; setting_value: unknown }>(
        "SELECT setting_key, setting_value FROM public.system_settings WHERE setting_group = 'seo'",
      ),
      dbQuery<{ slug: string }>(
        `SELECT slug FROM public.categories
         WHERE is_active = TRUE AND deleted_at IS NULL
         ORDER BY sort_order ASC, slug ASC`,
      ),
      dbQuery<{ slug: string }>(
        `SELECT slug FROM public.tools
         WHERE status = 'active' AND deleted_at IS NULL
         ORDER BY sort_order ASC, slug ASC`,
      ),
      dbQuery<{ slug: string; locale: 'vi' | 'en'; updated_at: Date | string }>(
        `SELECT slug, locale, updated_at
         FROM public.blog_posts
         WHERE status = 'published'
           AND is_indexable = TRUE
           AND deleted_at IS NULL
         ORDER BY published_at DESC NULLS LAST, slug ASC`,
      ),
    ]);

    const map = new Map(settingsRes.rows.map((r) => [r.setting_key, r.setting_value]));
    const rawCanonical = map.get('seo.canonical_base_url');
    const baseUrl = normalizeBaseUrl(
      typeof rawCanonical === 'string' ? rawCanonical : undefined,
      appUrl,
    );
    const sitemapEnabled = parseBoolSetting(map.get('seo.sitemap_enabled'), true);
    const robotsAllowIndex = parseBoolSetting(map.get('seo.robots_allow_index'), true);
    const rawNote = map.get('seo.robots_custom_note');
    const customNote = typeof rawNote === 'string' ? rawNote : '';

    const snapshot: SeoSnapshot = {
      fetchedAt: Date.now(),
      source: 'database',
      robotsAllowIndex,
      sitemapEnabled,
      baseUrl,
      customNote,
      sitemapData: {
        baseUrl,
        sitemapEnabled,
        categorySlugs: catsRes.rows.map((r) => r.slug),
        toolSlugs: toolsRes.rows.map((r) => r.slug),
        blogPosts: blogRes.rows.map((r) => ({
          slug: r.slug,
          locale: r.locale,
          updatedAt:
            r.updated_at instanceof Date ? r.updated_at.toISOString() : String(r.updated_at ?? ''),
        })),
      },
    };
    cachedSnapshot = snapshot;
    return snapshot;
  } catch (err) {
    // Log cleanly without leaking connection info; fall back conservatively to static catalog.
    logger.warn('seo_snapshot_db_fallback', {
      code: (err as { code?: string } | null)?.code ?? 'DB_READ_ERROR',
    });
    return buildStaticFallbackSnapshot(appUrl);
  }
}

export async function renderDynamicRobotsTxt(
  appUrl: string,
): Promise<{ body: string; source: 'database' | 'static-fallback'; allowIndex: boolean }> {
  const snap = await loadSeoSnapshot(appUrl);
  return {
    body: buildRobotsTxt({
      baseUrl: snap.baseUrl,
      robotsAllowIndex: snap.robotsAllowIndex,
      sitemapEnabled: snap.sitemapEnabled,
      customNote: snap.customNote,
    }),
    source: snap.source,
    allowIndex: snap.robotsAllowIndex,
  };
}

export async function renderDynamicSitemapXml(
  appUrl: string,
): Promise<
  | { enabled: true; xml: string; source: 'database' | 'static-fallback' }
  | { enabled: false; source: 'database' | 'static-fallback' }
> {
  const snap = await loadSeoSnapshot(appUrl);
  if (!snap.sitemapEnabled) {
    return { enabled: false, source: snap.source };
  }
  return {
    enabled: true,
    xml: buildSitemapXmlFromData(snap.sitemapData),
    source: snap.source,
  };
}
