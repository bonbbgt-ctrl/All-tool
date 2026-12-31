import test from 'node:test';
import assert from 'node:assert/strict';
import { filterTools, normalizeSearchText, paginateItems } from './catalog';
import { extractLocaleAndPath, matchRoute, switchLocaleInUrl } from './routes';
import { DEMO_TOOLS } from '../data/demoCatalog';

test('normalizeSearchText handles Vietnamese diacritics and case', () => {
  assert.equal(normalizeSearchText('Nén Ảnh Thông Minh'), 'nen anh thong minh');
  assert.equal(normalizeSearchText('Định dạng JSON'), 'dinh dang json');
});

test('filterTools filters by category, tier, and diacritic-insensitive query', () => {
  const imageTools = filterTools(DEMO_TOOLS, { locale: 'vi', category: 'image-tools' });
  assert.equal(imageTools.length, 4);

  const proPdf = filterTools(DEMO_TOOLS, { locale: 'en', category: 'pdf-tools', tier: 'pro' });
  assert.equal(proPdf.length, 1);
  assert.equal(proPdf[0]?.slug, 'pdf-splitter');

  const queryHit = filterTools(DEMO_TOOLS, { locale: 'vi', query: 'nen anh' });
  assert.equal(queryHit.some((item) => item.slug === 'image-compressor'), true);
});

test('paginateItems clamps page boundaries accurately', () => {
  const result = paginateItems([1, 2, 3, 4, 5], 99, 2);
  assert.equal(result.pagination.page, 3);
  assert.equal(result.pagination.totalPages, 3);
  assert.deepEqual(result.items, [5]);
});

test('bilingual route extraction, switching, and matching work cleanly', () => {
  assert.deepEqual(extractLocaleAndPath('/en/tools/json-formatter'), {
    locale: 'en',
    subPath: 'tools/json-formatter',
    hasPrefix: true,
  });

  assert.equal(
    switchLocaleInUrl('/vi/search', '?q=pdf', 'en'),
    '/en/search?q=pdf',
  );

  const matched = matchRoute('/en/categories/pdf-tools');
  assert.deepEqual(matched, { name: 'category', locale: 'en', slug: 'pdf-tools' });

  const missing = matchRoute('/vi/unknown-page');
  assert.deepEqual(missing, { name: 'not-found', locale: 'vi' });

  // Standalone /thuybgt admin routing & removal of public /admin URLs
  assert.deepEqual(matchRoute('/thuybgt'), { name: 'admin', locale: 'vi', section: 'overview' });
  assert.deepEqual(matchRoute('/thuybgt/tools'), { name: 'admin', locale: 'vi', section: 'tools' });
  assert.deepEqual(matchRoute('/thuybgt/unknown'), { name: 'not-found', locale: 'vi' });
  assert.deepEqual(matchRoute('/vi/admin'), { name: 'not-found', locale: 'vi' });
  assert.deepEqual(matchRoute('/en/admin'), { name: 'not-found', locale: 'en' });
  assert.deepEqual(matchRoute('/vi/thuybgt'), { name: 'not-found', locale: 'vi' });
  assert.deepEqual(matchRoute('/en/thuybgt'), { name: 'not-found', locale: 'en' });

  // User dashboard stays intact on both locales
  assert.deepEqual(matchRoute('/vi/dashboard'), { name: 'dashboard', locale: 'vi' });
  assert.deepEqual(matchRoute('/en/dashboard'), { name: 'dashboard', locale: 'en' });
});
