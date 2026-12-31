import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import express from 'express';
import type { DatabaseAdapter } from '../../database/client';
import { setDatabaseAdapter } from '../../database/client';
import { runMigrations } from '../../database/migrator';
import { runSeed } from '../../database/seed';
import { createApiV1Router } from '../modules';
import { addToolFavorite, recordToolUsage, writeAuditLog } from '../modules/analytics/repository';
import {
  createCategory,
  findCategoryBySlug,
  listActiveCategories,
  softDeleteCategoryById,
  updateCategoryById,
} from '../modules/categories/repository';
import { listPlans } from '../modules/plans/repository';
import { listPublicSettings } from '../modules/settings/repository';
import { loadServerEnv } from '../modules/shared/env';
import { BadRequestError, ConflictError } from '../modules/shared/errors';
import { apiErrorHandler, createCorsMiddleware } from '../modules/shared/middleware';
import {
  createTool,
  findToolBySlug,
  softDeleteToolBySlug,
  updateToolStatusBySlug,
} from '../modules/tools/repository';
import { createProfile, findRoleByCode, listRoles, softDeleteProfileById } from '../modules/users/repository';
import {
  assertSafeTestDatabaseUrl,
  closeHttpServer,
  isolateTestEnv,
  openCleanTestDatabase,
  type TestDatabaseHandle,
} from './test-harness';

const EXPECTED_TABLES = [
  'audit_logs',
  'auth_credentials',
  'auth_tokens',
  'blog_posts',
  'categories',
  'plan_features',
  'plans',
  'profiles',
  'roles',
  'schema_migrations',
  'subscriptions',
  'system_settings',
  'tool_favorites',
  'tool_translations',
  'tool_usage',
  'tools',
  'user_sessions',
];

async function startTestApp(): Promise<{ server: http.Server; baseUrl: string }> {
  const app = express();
  const env = {
    ...loadServerEnv(),
    corsOrigins: ['http://localhost:3000'],
  };
  app.use(express.json());
  app.use('/api/v1', createCorsMiddleware(env), createApiV1Router());
  app.use(apiErrorHandler);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  assert.ok(addr && typeof addr === 'object');
  return { server, baseUrl: `http://127.0.0.1:${addr.port}` };
}

describe('Phase 2.1 PostgreSQL backend integration', () => {
  let dbHandle: TestDatabaseHandle;
  let adapter: DatabaseAdapter;
  let server: http.Server;
  let baseUrl: string;
  let envHandle: ReturnType<typeof isolateTestEnv>;
  let originalLiveDbUrl: string | undefined;

  before(async () => {
    originalLiveDbUrl = process.env.DATABASE_URL;
    envHandle = isolateTestEnv({
      CORS_ORIGINS: 'http://localhost:3000',
    });
    const appInfo = await startTestApp();
    server = appInfo.server;
    baseUrl = appInfo.baseUrl;
  });

  after(async () => {
    if (dbHandle) {
      await dbHandle.close();
    } else {
      setDatabaseAdapter(null);
    }
    envHandle.restore();
    await closeHttpServer(server);
  });

  it('refuses unsafe TEST_DATABASE_URL targets and DATABASE_URL collisions', () => {
    assert.throws(
      () =>
        assertSafeTestDatabaseUrl(
          'postgresql://app:pw@127.0.0.1:5432/toolnova_production',
          'postgresql://app:pw@127.0.0.1:5432/other_db',
        ),
      /REFUSED_UNSAFE_TEST_DB/,
    );
    assert.throws(
      () =>
        assertSafeTestDatabaseUrl(
          'postgresql://app:pw@127.0.0.1:5432/toolnova_test',
          'postgresql://app:pw@127.0.0.1:5432/toolnova_test',
        ),
      /REFUSED_LIVE_DB_TARGET/,
    );
  });

  it('returns clean 503 when DATABASE_URL is not configured', async () => {
    delete process.env.DATABASE_URL;
    setDatabaseAdapter(null);

    const healthRes = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(healthRes.status, 200);
    const healthBody = (await healthRes.json()) as { success: boolean; data: { status: string } };
    assert.equal(healthBody.success, true);
    assert.equal(healthBody.data.status, 'ok');

    const dbHealthRes = await fetch(`${baseUrl}/api/v1/health/database`);
    assert.equal(dbHealthRes.status, 503);
    const dbHealthBody = (await dbHealthRes.json()) as {
      success: boolean;
      error: { code: string };
      data: { status: string; connected: boolean };
    };
    assert.equal(dbHealthBody.success, false);
    assert.equal(dbHealthBody.error.code, 'DATABASE_NOT_CONFIGURED');
    assert.equal(dbHealthBody.data.connected, false);

    const catsRes = await fetch(`${baseUrl}/api/v1/categories`);
    assert.equal(catsRes.status, 503);
    const catsBody = (await catsRes.json()) as { error: { code: string; message: string } };
    assert.equal(catsBody.error.code, 'DATABASE_NOT_CONFIGURED');
    assert.ok(!catsBody.error.message.includes('postgres://'));
  });

  it('connects to isolated test database and runs migrations idempotently', async () => {
    dbHandle = await openCleanTestDatabase({
      suiteName: 'db.integration',
      testDatabaseUrl: envHandle.testDatabaseUrl,
      liveDatabaseUrl: originalLiveDbUrl,
    });
    adapter = dbHandle.adapter;

    const ping = await adapter.query<{ ok: number }>('SELECT 1 AS ok');
    assert.equal(Number(ping.rows[0].ok), 1);

    const firstRun = await runMigrations({ adapter });
    assert.deepEqual(firstRun.applied, [
      '001_initial_schema.sql',
      '002_seed_demo_catalog.sql',
      '003_phase2_schema_extensions.sql',
      '004_auth_and_sessions.sql',
      '005_admin_cms_extensions.sql',
      '006_developer_tools_phase25.sql',
    ]);
    assert.equal(firstRun.skipped.length, 0);

    // Second run must skip all applied migrations without error
    const secondRun = await runMigrations({ adapter });
    assert.equal(secondRun.applied.length, 0);
    assert.equal(secondRun.skipped.length, 6);

    const tablesRes = await adapter.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public'
       ORDER BY table_name ASC`,
    );
    const actualTables = tablesRes.rows.map((r) => r.table_name);
    for (const expected of EXPECTED_TABLES) {
      assert.ok(actualTables.includes(expected), `Missing expected table: ${expected}`);
    }
  });

  it('returns migrated Developer Tools and empty plans cleanly before seed', async () => {
    const toolsRes = await fetch(`${baseUrl}/api/v1/tools`);
    assert.equal(toolsRes.status, 200);
    const toolsBody = (await toolsRes.json()) as {
      success: boolean;
      data: Array<{ categorySlug: string; status: string }>;
      meta: { pagination: { total: number } };
    };
    assert.equal(toolsBody.success, true);
    assert.equal(toolsBody.meta.pagination.total, 8);
    assert.ok(toolsBody.data.every((t) => t.categorySlug === 'developer-tools' && t.status === 'active'));

    const plansRes = await fetch(`${baseUrl}/api/v1/plans`);
    assert.equal(plansRes.status, 200);
    const plansBody = (await plansRes.json()) as { success: boolean; data: unknown[] };
    assert.deepEqual(plansBody.data, []);
  });

  it('seeds roles, plans, categories, and tools idempotently without default admin password', async () => {
    await runSeed({ adapter });
    await runSeed({ adapter });

    const roles = await listRoles();
    const roleCodes = roles.map((r) => r.code);
    assert.ok(roleCodes.includes('super_admin'));
    assert.ok(roleCodes.includes('admin'));
    assert.ok(roleCodes.includes('user'));

    const profileCount = await adapter.query<{ cnt: string | number }>(
      'SELECT COUNT(*)::int AS cnt FROM public.profiles',
    );
    assert.equal(Number(profileCount.rows[0].cnt), 0, 'Must never seed a default admin account');

    const plans = await listPlans();
    assert.deepEqual(
      plans.map((p) => p.code),
      ['free', 'pro_monthly', 'pro_yearly'],
    );
    assert.equal(plans.reduce((sum, p) => sum + p.features.length, 0), 12);

    const categories = await listActiveCategories();
    assert.equal(categories.length, 8);
    assert.equal(
      categories.reduce((sum, c) => sum + c.toolCount, 0),
      28,
    );

    const trCount = await adapter.query<{ cnt: string | number }>(
      'SELECT COUNT(*)::int AS cnt FROM public.tool_translations',
    );
    assert.equal(Number(trCount.rows[0].cnt), 56);

    const settings = await listPublicSettings();
    assert.ok(settings.some((s) => s.key === 'site.brand_name' && s.value === 'ToolNova'));
  });

  it('supports repository CRUD, soft delete, FK and duplicate constraints', async () => {
    // Category CRUD + duplicate check
    const createdCat = await createCategory({
      slug: 'test-utilities',
      iconName: 'Wrench',
      nameVi: 'Tiện ích thử nghiệm',
      nameEn: 'Test Utilities',
      descriptionVi: 'Danh mục phục vụ kiểm thử.',
      descriptionEn: 'Category created for integration tests.',
      sortOrder: 99,
      isActive: true,
    });
    assert.equal(createdCat.slug, 'test-utilities');

    await assert.rejects(
      () =>
        createCategory({
          slug: 'test-utilities',
          iconName: 'Wrench',
          nameVi: 'Trùng lặp',
          nameEn: 'Duplicate',
          descriptionVi: 'Kiểm tra lỗi trùng.',
          descriptionEn: 'Duplicate check.',
          sortOrder: 100,
          isActive: true,
        }),
      ConflictError,
    );

    const updatedCat = await updateCategoryById(createdCat.id, { nameEn: 'Updated Utilities' });
    assert.equal(updatedCat?.name.en, 'Updated Utilities');

    // Invalid foreign key must throw BadRequestError
    await assert.rejects(
      () =>
        createTool({
          categoryId: '00000000-0000-0000-0000-000000000000',
          slug: 'orphan-tool',
          iconName: 'Wrench',
          tier: 'free',
          status: 'planned',
          isFeatured: false,
          isPopular: false,
          isNew: false,
          sortOrder: 1,
          translations: [
            {
              locale: 'vi',
              title: 'Công cụ lỗi FK',
              shortDescription: 'Không có danh mục',
              overview: 'Kiểm tra ràng buộc khóa ngoại.',
              keywords: [],
              capabilities: [],
            },
          ],
        }),
      BadRequestError,
    );

    // Tool create -> duplicate -> update -> soft delete
    const createdTool = await createTool({
      categoryId: createdCat.id,
      slug: 'sample-test-tool',
      iconName: 'Code2',
      tier: 'pro',
      status: 'active',
      isFeatured: false,
      isPopular: false,
      isNew: true,
      usageLabelVi: 'Kiểm thử',
      usageLabelEn: 'Testing',
      sortOrder: 1,
      translations: [
        {
          locale: 'vi',
          title: 'Công cụ test',
          shortDescription: 'Mô tả ngắn',
          overview: 'Tổng quan kiểm thử.',
          keywords: ['test'],
          capabilities: ['Kiểm tra CRUD'],
        },
        {
          locale: 'en',
          title: 'Sample Test Tool',
          shortDescription: 'Short desc',
          overview: 'Integration test overview.',
          keywords: ['test'],
          capabilities: ['CRUD check'],
        },
      ],
    });
    assert.equal(createdTool.slug, 'sample-test-tool');

    await assert.rejects(
      () =>
        createTool({
          categoryId: createdCat.id,
          slug: 'sample-test-tool',
          iconName: 'Code2',
          tier: 'free',
          status: 'planned',
          isFeatured: false,
          isPopular: false,
          isNew: false,
          sortOrder: 2,
          translations: [
            {
              locale: 'en',
              title: 'Dup',
              shortDescription: 'Dup',
              overview: 'Dup',
              keywords: [],
              capabilities: [],
            },
          ],
        }),
      ConflictError,
    );

    const statusUpdated = await updateToolStatusBySlug('sample-test-tool', 'maintenance');
    assert.equal(statusUpdated, true);

    // User profile, tool_usage, tool_favorites (idempotent), audit_logs
    const userRole = await findRoleByCode('user');
    assert.ok(userRole);
    const profile = await createProfile({
      roleId: userRole.id,
      email: 'test-member@toolnova.example',
      fullName: 'Test Member',
    });
    const usageId = await recordToolUsage({
      toolId: createdTool.id,
      profileId: profile.id,
      action: 'view',
      locale: 'vi',
      durationMs: 42,
    });
    assert.ok(usageId);

    const favId1 = await addToolFavorite(profile.id, createdTool.id);
    const favId2 = await addToolFavorite(profile.id, createdTool.id);
    assert.equal(favId1, favId2);

    const auditId = await writeAuditLog({
      actorId: profile.id,
      action: 'tool.status_updated',
      entityType: 'tools',
      entityId: createdTool.id,
      status: 'success',
    });
    assert.ok(auditId);

    // Soft deletes hide rows cleanly without breaking history
    assert.equal(await softDeleteToolBySlug('sample-test-tool'), true);
    assert.equal(await findToolBySlug('sample-test-tool'), null);

    assert.equal(await softDeleteCategoryById(createdCat.id), true);
    assert.equal(await findCategoryBySlug('test-utilities'), null);

    assert.equal(await softDeleteProfileById(profile.id), true);
  });

  it('serves live PostgreSQL API endpoints with validation, pagination, and CORS safeguards', async () => {
    const dbHealthRes = await fetch(`${baseUrl}/api/v1/health/database`);
    assert.equal(dbHealthRes.status, 200);
    const dbHealthBody = (await dbHealthRes.json()) as {
      success: boolean;
      data: { connected: boolean; status: string; latencyMs: number };
    };
    assert.equal(dbHealthBody.success, true);
    assert.equal(dbHealthBody.data.connected, true);
    assert.equal(dbHealthBody.data.status, 'connected');
    assert.equal(typeof dbHealthBody.data.latencyMs, 'number');

    const catsRes = await fetch(`${baseUrl}/api/v1/categories`);
    assert.equal(catsRes.status, 200);
    const catsBody = (await catsRes.json()) as { data: Array<{ slug: string; toolCount: number }> };
    assert.equal(catsBody.data.length, 8);
    assert.equal(catsBody.data.find((c) => c.slug === 'developer-tools')?.toolCount, 8);

    const toolsRes = await fetch(`${baseUrl}/api/v1/tools?category=developer-tools&tier=free&page=1&limit=10`);
    assert.equal(toolsRes.status, 200);
    const toolsBody = (await toolsRes.json()) as {
      data: Array<{ slug: string }>;
      meta: { pagination: { total: number } };
    };
    assert.equal(toolsBody.meta.pagination.total, 7);
    assert.ok(toolsBody.data.some((t) => t.slug === 'json-formatter'));
    assert.ok(toolsBody.data.some((t) => t.slug === 'uuid-generator'));

    // SQL injection payload is safely treated as literal search text
    const sqliRes = await fetch(`${baseUrl}/api/v1/tools?q=${encodeURIComponent("' OR 1=1 --")}`);
    assert.equal(sqliRes.status, 200);
    const sqliBody = (await sqliRes.json()) as { data: unknown[]; meta: { pagination: { total: number } } };
    assert.equal(sqliBody.meta.pagination.total, 0);

    const detailRes = await fetch(`${baseUrl}/api/v1/tools/json-formatter`);
    assert.equal(detailRes.status, 200);
    const detailBody = (await detailRes.json()) as {
      data: { slug: string; translations: { vi: { title: string }; en: { title: string } } };
    };
    assert.equal(detailBody.data.slug, 'json-formatter');
    assert.equal(detailBody.data.translations.en.title, 'JSON Formatter');

    const notFoundRes = await fetch(`${baseUrl}/api/v1/tools/does-not-exist`);
    assert.equal(notFoundRes.status, 404);
    const notFoundBody = (await notFoundRes.json()) as { error: { code: string } };
    assert.equal(notFoundBody.error.code, 'TOOL_NOT_FOUND');

    const badSlugRes = await fetch(`${baseUrl}/api/v1/tools/INVALID_SLUG!!`);
    assert.equal(badSlugRes.status, 400);
    const badSlugBody = (await badSlugRes.json()) as { error: { code: string } };
    assert.equal(badSlugBody.error.code, 'VALIDATION_ERROR');

    const plansRes = await fetch(`${baseUrl}/api/v1/plans`);
    assert.equal(plansRes.status, 200);
    const plansBody = (await plansRes.json()) as {
      data: Array<{ code: string; features: unknown[] }>;
    };
    assert.deepEqual(
      plansBody.data.map((p) => p.code),
      ['free', 'pro_monthly', 'pro_yearly'],
    );
    assert.equal(plansBody.data[0].features.length, 4);

    // Backwards-compatible subscriptions/plans route reads PostgreSQL too
    const subPlansRes = await fetch(`${baseUrl}/api/v1/subscriptions/plans`);
    assert.equal(subPlansRes.status, 200);
    const subPlansBody = (await subPlansRes.json()) as { data: Array<{ code: string }> };
    assert.equal(subPlansBody.data.length, 3);

    // Disallowed CORS origin rejected cleanly
    const corsRes = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { Origin: 'https://evil.example.com' },
    });
    assert.equal(corsRes.status, 403);
    const corsBody = (await corsRes.json()) as { error: { code: string } };
    assert.equal(corsBody.error.code, 'CORS_ORIGIN_FORBIDDEN');
  });

  it('rolls back partial writes atomically when a transaction throws', async () => {
    await assert.rejects(
      () =>
        adapter.withTransaction(async (client) => {
          await client.query(
            `INSERT INTO public.categories (slug, icon_name, name_vi, name_en, description_vi, description_en, sort_order, is_active)
             VALUES ($1, 'Wrench', 'Rollback VI', 'Rollback EN', 'Desc VI', 'Desc EN', 999, TRUE)`,
            ['tx-rollback-probe'],
          );
          throw new Error('SIMULATED_TX_FAILURE');
        }),
      /SIMULATED_TX_FAILURE/,
    );

    const check = await adapter.query<{ cnt: number }>(
      `SELECT COUNT(*)::int AS cnt FROM public.categories WHERE slug = $1`,
      ['tx-rollback-probe'],
    );
    assert.equal(Number(check.rows[0].cnt), 0, 'Transaction rollback must leave zero partial rows');
  });

  it('records metadata-only tool usage events and enforces daily Free/Pro quota', async () => {
    // Missing CSRF must be rejected
    const noCsrfRes = await fetch(`${baseUrl}/api/v1/analytics/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        toolSlug: 'json-formatter',
        action: 'format',
        locale: 'vi',
        status: 'succeeded',
        durationMs: 12,
      }),
    });
    assert.equal(noCsrfRes.status, 403);

    // Obtain CSRF cookie + token
    const sessRes = await fetch(`${baseUrl}/api/v1/auth/session`);
    assert.equal(sessRes.status, 200);
    const csrfCookieLine = sessRes.headers.getSetCookie().find((c) => c.startsWith('tn_csrf='));
    assert.ok(csrfCookieLine);
    const csrfCookie = csrfCookieLine.split(';')[0];
    const csrfToken = ((await sessRes.json()) as { data: { csrfToken: string } }).data.csrfToken;

    // Unknown tool slug returns 404 TOOL_NOT_FOUND
    const unknownRes = await fetch(`${baseUrl}/api/v1/analytics/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: csrfCookie,
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({
        toolSlug: 'non-existent-dev-tool',
        action: 'run',
        locale: 'en',
        status: 'succeeded',
      }),
    });
    assert.equal(unknownRes.status, 404);
    const unknownBody = (await unknownRes.json()) as { error: { code: string } };
    assert.equal(unknownBody.error.code, 'TOOL_NOT_FOUND');

    // Capture baseline usage_count
    const beforeCount = await adapter.query<{ usage_count: number }>(
      `SELECT usage_count::int AS usage_count FROM public.tools WHERE slug = 'json-formatter'`,
    );

    // Valid anonymous event succeeds and increments tools.usage_count
    const okRes = await fetch(`${baseUrl}/api/v1/analytics/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: csrfCookie,
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({
        toolSlug: 'json-formatter',
        action: 'format',
        locale: 'vi',
        status: 'succeeded',
        durationMs: 18,
      }),
    });
    assert.equal(okRes.status, 201);
    const okBody = (await okRes.json()) as {
      success: boolean;
      data: { recorded: boolean; eventId: string; quota: { tier: string; dailyLimit: number } };
    };
    assert.equal(okBody.success, true);
    assert.equal(okBody.data.recorded, true);
    assert.ok(okBody.data.eventId);
    assert.equal(okBody.data.quota.tier, 'free');

    const afterCount = await adapter.query<{ usage_count: number }>(
      `SELECT usage_count::int AS usage_count FROM public.tools WHERE slug = 'json-formatter'`,
    );
    assert.equal(Number(afterCount.rows[0].usage_count), Number(beforeCount.rows[0].usage_count) + 1);

    // Verify Free vs Pro quota enforcement directly through transactional repository
    const userRole = await findRoleByCode('user');
    assert.ok(userRole);
    const freeProfile = await createProfile({
      roleId: userRole.id,
      email: 'quota-free@toolnova.example',
      fullName: 'Free Quota User',
    });
    const proProfile = await createProfile({
      roleId: userRole.id,
      email: 'quota-pro@toolnova.example',
      fullName: 'Pro Quota User',
    });
    await adapter.query(`UPDATE public.profiles SET plan_tier = 'pro' WHERE id = $1`, [proProfile.id]);

    const toolRow = await adapter.query<{ id: string }>(
      `SELECT id FROM public.tools WHERE slug = 'base64-encoder'`,
    );
    const base64ToolId = toolRow.rows[0].id;

    // Seed 10 usages today for Free user (free_daily_limit for base64-encoder is 10)
    for (let i = 0; i < 10; i += 1) {
      await recordToolUsage({
        toolId: base64ToolId,
        profileId: freeProfile.id,
        action: 'encode',
        locale: 'vi',
        status: 'succeeded',
      });
    }

    const { recordToolUsageEventWithQuota } = await import('../modules/analytics/repository');
    const freeExceeded = await recordToolUsageEventWithQuota({
      toolSlug: 'base64-encoder',
      profileId: freeProfile.id,
      action: 'encode',
      locale: 'vi',
      status: 'succeeded',
    });
    assert.equal(freeExceeded.recorded, false);
    assert.equal(freeExceeded.quotaExceeded, true);
    assert.equal(freeExceeded.dailyLimit, 10);
    assert.equal(freeExceeded.remaining, 0);

    // Pro user with 10 usages today still has plenty of quota (500/day)
    for (let i = 0; i < 10; i += 1) {
      await recordToolUsage({
        toolId: base64ToolId,
        profileId: proProfile.id,
        action: 'encode',
        locale: 'en',
        status: 'succeeded',
      });
    }
    const proAllowed = await recordToolUsageEventWithQuota({
      toolSlug: 'base64-encoder',
      profileId: proProfile.id,
      action: 'encode',
      locale: 'en',
      status: 'succeeded',
    });
    assert.equal(proAllowed.recorded, true);
    assert.equal(proAllowed.quotaExceeded, false);
    assert.equal(proAllowed.tier, 'pro');
    assert.equal(proAllowed.dailyLimit, 500);
    assert.equal(proAllowed.usedToday, 11);

    await softDeleteProfileById(freeProfile.id);
    await softDeleteProfileById(proProfile.id);
  });
});
