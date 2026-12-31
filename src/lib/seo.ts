import type { Locale } from '../types';
import { buildLocalePath, extractLocaleAndPath } from './routes';

export interface SeoPayload {
  title: string;
  description: string;
  locale: Locale;
  pathname: string;
  noIndex?: boolean;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, hreflang?: string): void {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hreflang) {
      el.setAttribute('hreflang', hreflang);
    }
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applySeoMetadata({ title, description, locale, pathname, noIndex = false }: SeoPayload): void {
  if (typeof document === 'undefined') {
    return;
  }

  document.title = title;
  document.documentElement.setAttribute('lang', locale);
  document.documentElement.setAttribute('data-locale', locale);

  upsertMeta('name', 'robots', noIndex ? 'noindex, nofollow, noarchive' : 'index, follow');
  upsertMeta('name', 'description', description);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:locale', locale === 'vi' ? 'vi_VN' : 'en_US');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);

  if (noIndex) {
    document.head
      .querySelectorAll('link[rel="canonical"], link[rel="alternate"][hreflang]')
      .forEach((node) => node.remove());
    upsertMeta('property', 'og:url', `${window.location.origin}${pathname}`);
    return;
  }

  const origin = window.location.origin;
  const { subPath } = extractLocaleAndPath(pathname);
  const canonicalUrl = `${origin}${buildLocalePath(locale, subPath)}`;
  const viUrl = `${origin}${buildLocalePath('vi', subPath)}`;
  const enUrl = `${origin}${buildLocalePath('en', subPath)}`;

  upsertMeta('property', 'og:url', canonicalUrl);
  upsertLink('canonical', canonicalUrl);
  upsertLink('alternate', viUrl, 'vi');
  upsertLink('alternate', enUrl, 'en');
  upsertLink('alternate', viUrl, 'x-default');
}
