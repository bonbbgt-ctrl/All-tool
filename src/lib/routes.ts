import type { Locale } from '../types';

export type MatchedRoute =
  | { name: 'home'; locale: Locale }
  | { name: 'tools'; locale: Locale }
  | { name: 'category'; locale: Locale; slug: string }
  | { name: 'tool'; locale: Locale; slug: string }
  | { name: 'search'; locale: Locale; query: string }
  | { name: 'pricing'; locale: Locale }
  | { name: 'login'; locale: Locale }
  | { name: 'register'; locale: Locale }
  | { name: 'forgot-password'; locale: Locale }
  | { name: 'reset-password'; locale: Locale; token: string }
  | { name: 'verify-email'; locale: Locale; token: string }
  | { name: 'dashboard'; locale: Locale }
  | { name: 'profile'; locale: Locale }
  | { name: 'settings'; locale: Locale }
  | { name: 'subscription'; locale: Locale }
  | { name: 'blog'; locale: Locale }
  | { name: 'blog-detail'; locale: Locale; slug: string }
  | { name: 'about'; locale: Locale }
  | { name: 'contact'; locale: Locale }
  | { name: 'privacy'; locale: Locale }
  | { name: 'terms'; locale: Locale }
  | { name: 'admin'; locale: Locale; section: string }
  | { name: 'not-found'; locale: Locale };

export const DEFAULT_LOCALE: Locale = 'vi';
export const ADMIN_BASE_PATH = '/thuybgt';
const ADMIN_SECTIONS = new Set(['overview', 'tools', 'users', 'content', 'seo', 'settings', 'audit']);

export function buildAdminPath(section = 'overview'): string {
  return section === 'overview' ? ADMIN_BASE_PATH : `${ADMIN_BASE_PATH}/${section}`;
}

export function isAdminPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return clean === ADMIN_BASE_PATH || clean.startsWith(`${ADMIN_BASE_PATH}/`);
}

export function buildLocalePath(locale: Locale, subPath = ''): string {
  const clean = subPath.replace(/^\/+/, '').replace(/\/+$/, '');
  return clean ? `/${locale}/${clean}` : `/${locale}`;
}

export function extractLocaleAndPath(pathname: string): { locale: Locale; subPath: string; hasPrefix: boolean } {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/vi' || clean.startsWith('/vi/')) {
    return {
      locale: 'vi',
      subPath: clean.slice(3).replace(/^\/+/, ''),
      hasPrefix: true,
    };
  }
  if (clean === '/en' || clean.startsWith('/en/')) {
    return {
      locale: 'en',
      subPath: clean.slice(3).replace(/^\/+/, ''),
      hasPrefix: true,
    };
  }
  return {
    locale: DEFAULT_LOCALE,
    subPath: clean.replace(/^\/+/, ''),
    hasPrefix: false,
  };
}

export function switchLocaleInUrl(pathname: string, search: string, targetLocale: Locale): string {
  const { subPath } = extractLocaleAndPath(pathname);
  const nextPath = buildLocalePath(targetLocale, subPath);
  return `${nextPath}${search}`;
}

export function matchRoute(pathname: string, search = ''): MatchedRoute {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';

  // Standalone admin area at /thuybgt (never locale-prefixed)
  if (cleanPath === ADMIN_BASE_PATH) {
    return { name: 'admin', locale: DEFAULT_LOCALE, section: 'overview' };
  }
  if (cleanPath.startsWith(`${ADMIN_BASE_PATH}/`)) {
    const adminSegments = cleanPath.slice(ADMIN_BASE_PATH.length + 1).split('/').filter(Boolean);
    if (adminSegments.length === 1 && adminSegments[0] && ADMIN_SECTIONS.has(adminSegments[0])) {
      return { name: 'admin', locale: DEFAULT_LOCALE, section: adminSegments[0] };
    }
    return { name: 'not-found', locale: DEFAULT_LOCALE };
  }

  const { locale, subPath } = extractLocaleAndPath(pathname);
  const params = new URLSearchParams(search);

  if (!subPath) {
    return { name: 'home', locale };
  }

  const segments = subPath.split('/').filter(Boolean);
  const [first, second] = segments;

  if (segments.length === 1) {
    switch (first) {
      case 'tools':
        return { name: 'tools', locale };
      case 'search':
        return { name: 'search', locale, query: params.get('q') ?? '' };
      case 'pricing':
        return { name: 'pricing', locale };
      case 'login':
        return { name: 'login', locale };
      case 'register':
        return { name: 'register', locale };
      case 'forgot-password':
        return { name: 'forgot-password', locale };
      case 'reset-password':
        return { name: 'reset-password', locale, token: params.get('token') ?? '' };
      case 'verify-email':
        return { name: 'verify-email', locale, token: params.get('token') ?? '' };
      case 'dashboard':
        return { name: 'dashboard', locale };
      case 'profile':
        return { name: 'profile', locale };
      case 'settings':
        return { name: 'settings', locale };
      case 'subscription':
        return { name: 'subscription', locale };
      case 'blog':
        return { name: 'blog', locale };
      case 'about':
        return { name: 'about', locale };
      case 'contact':
        return { name: 'contact', locale };
      case 'privacy':
        return { name: 'privacy', locale };
      case 'terms':
        return { name: 'terms', locale };
      default:
        return { name: 'not-found', locale };
    }
  }

  if (segments.length === 2 && second) {
    if (first === 'categories') {
      return { name: 'category', locale, slug: second };
    }
    if (first === 'tools') {
      return { name: 'tool', locale, slug: second };
    }
    if (first === 'blog') {
      return { name: 'blog-detail', locale, slug: second };
    }
  }

  return { name: 'not-found', locale };
}
