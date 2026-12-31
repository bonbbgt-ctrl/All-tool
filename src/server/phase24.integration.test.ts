import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import cookieParser from 'cookie-parser';
import express from 'express';
import { type DatabaseAdapter, setDatabaseAdapter, verifyDatabaseSchema } from '../../database/client';
import { grantSuperAdminRoleByEmail } from '../../scripts/grant-super-admin';
import { createApiV1Router } from '../modules';
import {
  invalidateSeoCache,
  renderDynamicRobotsTxt,
  renderDynamicSitemapXml,
} from '../modules/seo/service';
import { loadServerEnv } from '../modules/shared/env';
import { isEmailConfigured, verifySmtpConnection } from '../modules/shared/mail';
import { apiErrorHandler, createCorsMiddleware } from '../modules/shared/middleware';
import { resetAllRateLimiters } from '../modules/shared/rateLimit';
import {
  closeHttpServer,
  isolateTestEnv,
  openCleanTestDatabase,
  type TestDatabaseHandle,
} from './test-harness';

describe('Phase 2.4 production readiness integration', () => {
  let dbHandle: TestDatabaseHandle;
  let adapter: DatabaseAdapter;
  let server: http.Server;
  let baseUrl: string;
  let envHandle: ReturnType<typeof isolateTestEnv>;

  before(async () => {
    const originalLiveDbUrl = process.env.DATABASE_URL;
    envHandle = isolateTestEnv({
      CORS_ORIGINS: 'http://localhost:3000,https://toolnova.example',
    });
    resetAllRateLimiters();
    invalidateSeoCache();

    dbHandle = await openCleanTestDatabase({
      suiteName: 'phase24.integration',
      testDatabaseUrl: envHandle.testDatabaseUrl,
      liveDatabaseUrl: originalLiveDbUrl,
      migrate: true,
      seed: true,
    });
    adapter = dbHandle.adapter;

    const app = express();
    app.set('trust proxy', 1);
    const env = loadServerEnv();
    app.use(cookieParser());
    app.use(express.json());
    app.use('/api/v1', createCorsMiddleware(env), createApiV1Router());
    app.use(apiErrorHandler);

    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    invalidateSeoCache();
    if (dbHandle) {
      await dbHandle.close();
    } else {
      setDatabaseAdapter(null);
    }
    envHandle.restore();
    await closeHttpServer(server);
  });

  it('verifies complete schema (migrations 001-006, FKs, indexes, constraints, transactions)', async () => {
    const report = await verifyDatabaseSchema();
    assert.equal(report.connected, true);
    assert.deepEqual(report.appliedMigrations, [
      '001_initial_schema.sql',
      '002_seed_demo_catalog.sql',
      '003_phase2_schema_extensions.sql',
      '004_auth_and_sessions.sql',
      '005_admin_cms_extensions.sql',
      '006_developer_tools_phase25.sql',
    ]);
    assert.deepEqual(report.missingTables, []);
    assert.ok(report.foreignKeysCount >= 12);
    assert.ok(report.indexesCount >= 25);
    assert.ok(report.uniqueConstraintsCount >= 10);
    assert.ok(report.checkConstraintsCount >= 15);
    assert.equal(report.transactionCheckPassed, true);
  });

  it('reports SMTP honestly as unconfigured when SMTP env vars are missing', async () => {
    assert.equal(isEmailConfigured(), false);
    const verify = await verifySmtpConnection();
    assert.deepEqual(verify, {
      configured: false,
      verified: false,
      reason: 'EMAIL_NOT_CONFIGURED',
    });
  });

  it('emits HttpOnly; Secure; SameSite=None; Partitioned cookies behind HTTPS proxy and grants super_admin via CLI helper', async () => {
    // Get CSRF token behind HTTPS proxy
    const sessRes = await fetch(`${baseUrl}/api/v1/auth/session`, {
      headers: {
        Origin: 'https://toolnova.example',
        'X-Forwarded-Proto': 'https',
      },
    });
    assert.equal(sessRes.status, 200);
    const sessCookies = sessRes.headers.getSetCookie();
    const csrfCookieLine = sessCookies.find((c) => c.startsWith('tn_csrf='));
    assert.ok(csrfCookieLine);
    assert.ok(/Secure/i.test(csrfCookieLine));
    assert.ok(/SameSite=None/i.test(csrfCookieLine));
    assert.ok(/Partitioned/i.test(csrfCookieLine));

    const csrfToken = ((await sessRes.json()) as { data: { csrfToken: string } }).data.csrfToken;
    const csrfCookiePair = csrfCookieLine.split(';')[0];

    // Register user
    const regRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: {
        Origin: 'https://toolnova.example',
        'X-Forwarded-Proto': 'https',
        'Content-Type': 'application/json',
        Cookie: csrfCookiePair,
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({
        fullName: 'Operator Admin',
        email: 'operator@toolnova.test',
        password: 'StrongPassword123!',
        confirmPassword: 'StrongPassword123!',
        acceptTerms: true,
      }),
    });
    assert.equal(regRes.status, 201);

    // Login behind HTTPS proxy -> verify HttpOnly; Secure; SameSite=None; Partitioned
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: {
        Origin: 'https://toolnova.example',
        'X-Forwarded-Proto': 'https',
        'Content-Type': 'application/json',
        Cookie: csrfCookiePair,
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({
        email: 'operator@toolnova.test',
        password: 'StrongPassword123!',
      }),
    });
    assert.equal(loginRes.status, 200);
    const loginCookies = loginRes.headers.getSetCookie();
    const sessionLine = loginCookies.find((c) => c.startsWith('tn_session='));
    const refreshLine = loginCookies.find((c) => c.startsWith('tn_refresh='));
    assert.ok(sessionLine);
    assert.ok(refreshLine);
    for (const line of [sessionLine, refreshLine]) {
      assert.ok(/HttpOnly/i.test(line));
      assert.ok(/Secure/i.test(line));
      assert.ok(/SameSite=None/i.test(line));
      assert.ok(/Partitioned/i.test(line));
    }

    // Grant super_admin fails on unknown account
    await assert.rejects(() => grantSuperAdminRoleByEmail('missing@toolnova.test'));

    // Grant super_admin succeeds on active account and writes audit log
    const grant1 = await grantSuperAdminRoleByEmail('operator@toolnova.test', {
      source: 'integration_test',
    });
    assert.equal(grant1.previousRole, 'user');
    assert.equal(grant1.newRole, 'super_admin');
    assert.equal(grant1.alreadySuperAdmin, false);

    // Idempotent second call
    const grant2 = await grantSuperAdminRoleByEmail('operator@toolnova.test');
    assert.equal(grant2.alreadySuperAdmin, true);

    const auditRes = await adapter.query<{ action: string; changes_json: Record<string, unknown> }>(
      "SELECT action, changes_json FROM public.audit_logs WHERE action = 'cli.super_admin_granted'",
    );
    assert.equal(auditRes.rows.length, 1);
    assert.equal(auditRes.rows[0].changes_json.newRole, 'super_admin');
  });

  it('connects dynamic robots.txt and sitemap.xml to system_settings and excludes noindex posts', async () => {
    // Seed 2 published posts (1 indexable, 1 noindex) + 1 draft post
    await adapter.query(
      `INSERT INTO public.blog_posts (slug, locale, title, excerpt, content_markdown, status, is_indexable, published_at)
       VALUES
         ('indexable-guide', 'vi', 'Guide OK', 'Excerpt text', 'Content markdown long enough.', 'published', TRUE, NOW()),
         ('hidden-noindex-guide', 'vi', 'Hidden Guide', 'Excerpt text', 'Content markdown long enough.', 'published', FALSE, NOW()),
         ('unpublished-draft', 'en', 'Draft Guide', 'Excerpt text', 'Content markdown long enough.', 'draft', TRUE, NULL)`,
    );

    await adapter.query(
      `INSERT INTO public.system_settings (setting_key, setting_group, setting_value, is_public)
       VALUES
         ('seo.canonical_base_url', 'seo', '"https://prod.toolnova.example"'::jsonb, TRUE),
         ('seo.sitemap_enabled', 'seo', 'true'::jsonb, FALSE),
         ('seo.robots_allow_index', 'seo', 'true'::jsonb, FALSE),
         ('seo.robots_custom_note', 'seo', '"Disallow /thuybgt leak test"'::jsonb, FALSE)
       ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value`,
    );

    invalidateSeoCache();
    const robotsAllowed = await renderDynamicRobotsTxt('https://fallback.example');
    assert.equal(robotsAllowed.source, 'database');
    assert.equal(robotsAllowed.allowIndex, true);
    assert.ok(robotsAllowed.body.includes('Sitemap: https://prod.toolnova.example/sitemap.xml'));
    assert.ok(!robotsAllowed.body.toLowerCase().includes('thuybgt'));

    const sitemapOn = await renderDynamicSitemapXml('https://fallback.example');
    assert.equal(sitemapOn.enabled, true);
    assert.equal(sitemapOn.source, 'database');
    assert.ok(sitemapOn.xml.includes('https://prod.toolnova.example/vi/blog/indexable-guide'));
    assert.ok(!sitemapOn.xml.includes('hidden-noindex-guide'));
    assert.ok(!sitemapOn.xml.includes('unpublished-draft'));
    assert.ok(!sitemapOn.xml.toLowerCase().includes('thuybgt'));

    // Toggle robotsAllowIndex = false and sitemapEnabled = false
    await adapter.query(
      `UPDATE public.system_settings SET setting_value = 'false'::jsonb
       WHERE setting_key IN ('seo.sitemap_enabled', 'seo.robots_allow_index')`,
    );
    invalidateSeoCache();

    const robotsBlocked = await renderDynamicRobotsTxt('https://fallback.example');
    assert.equal(robotsBlocked.allowIndex, false);
    assert.ok(robotsBlocked.body.includes('Disallow: /'));
    assert.ok(!robotsBlocked.body.includes('Sitemap:'));

    const sitemapOff = await renderDynamicSitemapXml('https://fallback.example');
    assert.equal(sitemapOff.enabled, false);
  });
});
