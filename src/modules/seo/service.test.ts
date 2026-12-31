import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRobotsTxt,
  buildSitemapXmlFromData,
  sanitizeRobotsComment,
} from './service';
import { getSmtpDiagnosticStatus, sanitizeMailErrorCode } from '../shared/mail';

test('buildRobotsTxt respects robotsAllowIndex, sitemapEnabled, and hides admin routes', () => {
  const allowed = buildRobotsTxt({
    baseUrl: 'https://toolnova.example/',
    robotsAllowIndex: true,
    sitemapEnabled: true,
    customNote: 'ToolNova public crawler policy',
  });
  assert.ok(allowed.includes('Allow: /'));
  assert.ok(allowed.includes('Disallow: /api/'));
  assert.ok(allowed.includes('Sitemap: https://toolnova.example/sitemap.xml'));
  assert.ok(!allowed.toLowerCase().includes('thuybgt'));

  const blocked = buildRobotsTxt({
    baseUrl: 'https://toolnova.example',
    robotsAllowIndex: false,
    sitemapEnabled: true,
  });
  assert.ok(blocked.includes('Disallow: /'));
  assert.ok(!blocked.includes('Allow: /'));
  assert.ok(!blocked.includes('Sitemap:'));
  assert.ok(!blocked.toLowerCase().includes('thuybgt'));

  const noSitemap = buildRobotsTxt({
    baseUrl: 'https://toolnova.example',
    robotsAllowIndex: true,
    sitemapEnabled: false,
  });
  assert.ok(noSitemap.includes('Allow: /'));
  assert.ok(!noSitemap.includes('Sitemap:'));
});

test('sanitizeRobotsComment strips newlines and refuses to disclose admin path', () => {
  assert.equal(sanitizeRobotsComment('Safe note\nDisallow: /secret'), '# Safe note Disallow: /secret');
  assert.equal(sanitizeRobotsComment('Do not crawl /thuybgt'), null);
  assert.equal(sanitizeRobotsComment('Internal admin panel'), null);
  assert.equal(sanitizeRobotsComment('   '), null);
});

test('buildSitemapXmlFromData includes public routes and indexable posts while blocking hidden slugs', () => {
  const xml = buildSitemapXmlFromData({
    baseUrl: 'https://toolnova.example',
    sitemapEnabled: true,
    categorySlugs: ['image-tools', 'thuybgt-leak'],
    toolSlugs: ['json-formatter', 'admin-panel'],
    blogPosts: [
      { slug: 'hello-world', locale: 'vi', updatedAt: '2026-12-20T00:00:00Z' },
      { slug: 'secret-thuybgt-post', locale: 'en' },
    ],
  });

  assert.ok(xml.includes('https://toolnova.example/vi/categories/image-tools'));
  assert.ok(xml.includes('https://toolnova.example/en/tools/json-formatter'));
  assert.ok(xml.includes('https://toolnova.example/vi/blog/hello-world'));
  assert.ok(xml.includes('<lastmod>2026-12-20</lastmod>'));
  assert.ok(!xml.includes('thuybgt'));
  assert.ok(!xml.includes('admin-panel'));
});

test('mail diagnostics and error sanitizer never leak credentials or raw error messages', () => {
  const prevHost = process.env.SMTP_HOST;
  const prevFrom = process.env.MAIL_FROM;
  delete process.env.SMTP_HOST;
  delete process.env.MAIL_FROM;
  try {
    const diag = getSmtpDiagnosticStatus();
    assert.equal(diag.configured, false);
    assert.ok(diag.missingEnv.includes('SMTP_HOST'));
    assert.ok(diag.missingEnv.includes('MAIL_FROM'));
  } finally {
    if (prevHost !== undefined) process.env.SMTP_HOST = prevHost;
    if (prevFrom !== undefined) process.env.MAIL_FROM = prevFrom;
  }

  assert.equal(sanitizeMailErrorCode({ code: 'EAUTH', message: 'Invalid password Secret123!' }), 'EAUTH');
  assert.equal(sanitizeMailErrorCode(new Error('535 user:pass@smtp.example.com')), 'SMTP_ERROR');
});
