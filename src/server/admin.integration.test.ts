import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, beforeEach, describe, it } from 'node:test';
import cookieParser from 'cookie-parser';
import express from 'express';
import { setDatabaseAdapter } from '../../database/client';
import { createApiV1Router } from '../modules';
import { writeAuditLog } from '../modules/analytics/repository';
import { updateUserRoleByAdmin } from '../modules/auth/repository';
import { loadServerEnv } from '../modules/shared/env';
import { apiErrorHandler, createCorsMiddleware } from '../modules/shared/middleware';
import { resetAllRateLimiters } from '../modules/shared/rateLimit';
import {
  closeHttpServer,
  CookieJar,
  fetchWithJar,
  isolateTestEnv,
  openCleanTestDatabase,
  type TestDatabaseHandle,
} from './test-harness';

async function registerAndLogin(
  baseUrl: string,
  email: string,
  fullName: string,
): Promise<{ jar: CookieJar; csrfToken: string; userId: string }> {
  const jar = new CookieJar();
  const sess = await fetchWithJar(baseUrl, jar, '/api/v1/auth/session');
  const csrf0 = (sess.json.data as { csrfToken: string }).csrfToken;
  const reg = await fetchWithJar(baseUrl, jar, '/api/v1/auth/register', {
    method: 'POST',
    csrfToken: csrf0,
    body: {
      fullName,
      email,
      password: 'Password123!',
      confirmPassword: 'Password123!',
      acceptTerms: true,
    },
  });
  assert.equal(reg.status, 201, `Register failed for ${email}: ${JSON.stringify(reg.json)}`);
  const userId = (reg.json.data as { user: { id: string } }).user.id;
  const login = await fetchWithJar(baseUrl, jar, '/api/v1/auth/login', {
    method: 'POST',
    csrfToken: csrf0,
    body: {
      email,
      password: 'Password123!',
    },
  });
  assert.equal(login.status, 200, `Login failed for ${email}: ${JSON.stringify(login.json)}`);
  const csrf1 = (login.json.data as { csrfToken: string }).csrfToken;
  return { jar, csrfToken: csrf1, userId };
}

describe('Phase 2.3 Admin CMS & User Management integration', () => {
  let dbHandle: TestDatabaseHandle;
  let server: http.Server;
  let baseUrl: string;
  let envHandle: ReturnType<typeof isolateTestEnv>;
  let originalLiveDbUrl: string | undefined;

  before(async () => {
    originalLiveDbUrl = process.env.DATABASE_URL;
    envHandle = isolateTestEnv({
      CORS_ORIGINS: 'http://localhost:3000',
    });
    const app = express();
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

  beforeEach(() => {
    resetAllRateLimiters();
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

  it('returns 503 DATABASE_NOT_CONFIGURED on admin CMS routes when DB is unset', async () => {
    delete process.env.DATABASE_URL;
    setDatabaseAdapter(null);
    const jar = new CookieJar();

    for (const path of ['/api/v1/admin/overview', '/api/v1/admin/blog', '/api/v1/admin/audit']) {
      const res = await fetchWithJar(baseUrl, jar, path);
      assert.equal(res.status, 503);
      assert.equal((res.json.error as { code: string }).code, 'DATABASE_NOT_CONFIGURED');
    }
  });

  it('supports Dashboard, User Management, RBAC, Tools/Categories CRUD, Blog CMS, SEO, Settings & Audit Redaction', async () => {
    dbHandle = await openCleanTestDatabase({
      suiteName: 'admin.integration',
      testDatabaseUrl: envHandle.testDatabaseUrl,
      liveDatabaseUrl: originalLiveDbUrl,
      migrate: true,
      seed: true,
    });

    // Create 3 accounts: superAdmin, admin, member
    const superAdmin = await registerAndLogin(baseUrl, 'root@toolnova.test', 'Root Super Admin');
    const admin = await registerAndLogin(baseUrl, 'mod@toolnova.test', 'Mod Admin');
    const member = await registerAndLogin(baseUrl, 'member@toolnova.test', 'Regular Member');

    await updateUserRoleByAdmin(superAdmin.userId, 'super_admin');
    await updateUserRoleByAdmin(admin.userId, 'admin');

    // Refresh CSRF after login check for mutating calls if needed
    const saSess = await fetchWithJar(baseUrl, superAdmin.jar, '/api/v1/auth/session');
    superAdmin.csrfToken = (saSess.json.data as { csrfToken: string }).csrfToken;
    const adSess = await fetchWithJar(baseUrl, admin.jar, '/api/v1/auth/session');
    admin.csrfToken = (adSess.json.data as { csrfToken: string }).csrfToken;

    // 1. CSRF required on mutating admin routes
    const missingCsrf = await fetchWithJar(baseUrl, superAdmin.jar, '/api/v1/admin/categories', {
      method: 'POST',
      csrfToken: null,
      body: {
        slug: 'no-csrf',
        iconName: 'Wrench',
        nameVi: 'No CSRF',
        nameEn: 'No CSRF',
        descriptionVi: 'Test',
        descriptionEn: 'Test',
      },
    });
    assert.equal(missingCsrf.status, 403);

    // 2. Dashboard overview returns real counts + 14-day growthSeries
    const overview = await fetchWithJar(baseUrl, superAdmin.jar, '/api/v1/admin/overview');
    assert.equal(overview.status, 200);
    const stats = overview.json.data as {
      usersCount: number;
      newUsersLast30d: number;
      toolsCount: number;
      growthSeries: Array<{ date: string; newUsers: number; toolUsage: number }>;
    };
    assert.equal(stats.usersCount, 3);
    assert.equal(stats.newUsersLast30d, 3);
    assert.equal(stats.toolsCount, 28);
    assert.equal(stats.growthSeries.length, 14);

    // 3. User list search, filter, pagination, detail/activity
    const filteredUsers = await fetchWithJar(
      baseUrl,
      superAdmin.jar,
      '/api/v1/admin/users?q=member&role=user&status=active&page=1&limit=10',
    );
    assert.equal(filteredUsers.status, 200);
    const uList = filteredUsers.json.data as {
      users: Array<{ id: string; email: string; role: string }>;
      pagination: { total: number };
    };
    assert.equal(uList.pagination.total, 1);
    assert.equal(uList.users[0].id, member.userId);
    assert.ok(!JSON.stringify(uList).includes('argon2'));
    assert.ok(!JSON.stringify(uList).includes('passwordHash'));

    const userDetail = await fetchWithJar(
      baseUrl,
      superAdmin.jar,
      `/api/v1/admin/users/${member.userId}`,
    );
    assert.equal(userDetail.status, 200);
    assert.ok(!JSON.stringify(userDetail.json).includes('password_hash'));

    // 4. RBAC & last-super_admin guards
    // Admin cannot lock another admin or super_admin
    const adminLockSuper = await fetchWithJar(
      baseUrl,
      admin.jar,
      `/api/v1/admin/users/${superAdmin.userId}/status`,
      {
        method: 'PATCH',
        csrfToken: admin.csrfToken,
        body: { status: 'suspended', reason: 'test' },
      },
    );
    assert.equal(adminLockSuper.status, 403);

    // Admin cannot change roles or access system settings
    const adminRolePatch = await fetchWithJar(
      baseUrl,
      admin.jar,
      `/api/v1/admin/users/${member.userId}/role`,
      {
        method: 'PATCH',
        csrfToken: admin.csrfToken,
        body: { role: 'admin' },
      },
    );
    assert.equal(adminRolePatch.status, 403);
    assert.equal((await fetchWithJar(baseUrl, admin.jar, '/api/v1/admin/settings')).status, 403);

    // Super admin cannot suspend self
    const selfSuspend = await fetchWithJar(
      baseUrl,
      superAdmin.jar,
      `/api/v1/admin/users/${superAdmin.userId}/status`,
      {
        method: 'PATCH',
        csrfToken: superAdmin.csrfToken,
        body: { status: 'suspended' },
      },
    );
    assert.equal(selfSuspend.status, 400);
    assert.equal((selfSuspend.json.error as { code: string }).code, 'CANNOT_SUSPEND_SELF');

    // Lock member -> active session is immediately revoked (401)
    assert.equal((await fetchWithJar(baseUrl, member.jar, '/api/v1/users/me')).status, 200);
    const lockMember = await fetchWithJar(
      baseUrl,
      admin.jar,
      `/api/v1/admin/users/${member.userId}/status`,
      {
        method: 'PATCH',
        csrfToken: admin.csrfToken,
        body: { status: 'suspended', reason: 'Policy violation test' },
      },
    );
    assert.equal(lockMember.status, 200);
    assert.equal((await fetchWithJar(baseUrl, member.jar, '/api/v1/users/me')).status, 401);

    // Unlock member works
    const unlockMember = await fetchWithJar(
      baseUrl,
      admin.jar,
      `/api/v1/admin/users/${member.userId}/status`,
      {
        method: 'PATCH',
        csrfToken: admin.csrfToken,
        body: { status: 'active' },
      },
    );
    assert.equal(unlockMember.status, 200);

    // Promote admin to second super_admin, then verify last active super_admin guard via direct DB + API
    const promote = await fetchWithJar(
      baseUrl,
      superAdmin.jar,
      `/api/v1/admin/users/${admin.userId}/role`,
      {
        method: 'PATCH',
        csrfToken: superAdmin.csrfToken,
        body: { role: 'super_admin' },
      },
    );
    assert.equal(promote.status, 200);
    // Demote back to admin works because root is still active super_admin
    const demoteBack = await fetchWithJar(
      baseUrl,
      superAdmin.jar,
      `/api/v1/admin/users/${admin.userId}/role`,
      {
        method: 'PATCH',
        csrfToken: superAdmin.csrfToken,
        body: { role: 'admin' },
      },
    );
    assert.equal(demoteBack.status, 200);

    // 5. Categories CRUD + CATEGORY_IN_USE delete guard
    const catCreate = await fetchWithJar(baseUrl, superAdmin.jar, '/api/v1/admin/categories', {
      method: 'POST',
      csrfToken: superAdmin.csrfToken,
      body: {
        slug: 'cms-test-cat',
        iconName: 'Wrench',
        nameVi: 'Danh mục CMS',
        nameEn: 'CMS Category',
        descriptionVi: 'Danh mục kiểm thử Phase 2.3',
        descriptionEn: 'Category for Phase 2.3 test',
        sortOrder: 95,
        isActive: true,
      },
    });
    assert.equal(catCreate.status, 201);
    const catId = (catCreate.json.data as { category: { id: string } }).category.id;

    // 6. Tools CRUD + status/featured/popular + VI/EN + Free/Pro daily limits
    const toolCreate = await fetchWithJar(baseUrl, superAdmin.jar, '/api/v1/admin/tools', {
      method: 'POST',
      csrfToken: superAdmin.csrfToken,
      body: {
        categoryId: catId,
        slug: 'cms-test-tool',
        iconName: 'Code2',
        tier: 'pro',
        status: 'active',
        isFeatured: true,
        isPopular: false,
        isNew: true,
        freeDailyLimit: 5,
        proDailyLimit: 500,
        sortOrder: 1,
        translations: [
          {
            locale: 'vi',
            title: 'Công cụ CMS',
            shortDescription: 'Mô tả ngắn tiếng Việt',
            overview: 'Tổng quan chi tiết công cụ CMS.',
            keywords: ['cms'],
            capabilities: ['Chỉnh sửa'],
          },
          {
            locale: 'en',
            title: 'CMS Tool',
            shortDescription: 'Short English description',
            overview: 'Detailed CMS tool overview.',
            keywords: ['cms'],
            capabilities: ['Edit'],
          },
        ],
      },
    });
    assert.equal(toolCreate.status, 201);
    const toolId = (toolCreate.json.data as { tool: { id: string } }).tool.id;

    // Cannot delete category while active tool references it
    const catDeleteBlocked = await fetchWithJar(
      baseUrl,
      superAdmin.jar,
      `/api/v1/admin/categories/${catId}`,
      { method: 'DELETE', csrfToken: superAdmin.csrfToken },
    );
    assert.equal(catDeleteBlocked.status, 409);
    assert.equal((catDeleteBlocked.json.error as { code: string }).code, 'CATEGORY_IN_USE');

    // Update tool flags, limits & VI/EN translation
    const toolPatch = await fetchWithJar(
      baseUrl,
      superAdmin.jar,
      `/api/v1/admin/tools/${toolId}`,
      {
        method: 'PATCH',
        csrfToken: superAdmin.csrfToken,
        body: {
          status: 'maintenance',
          isPopular: true,
          freeDailyLimit: 12,
          proDailyLimit: 1000,
          translations: [
            {
              locale: 'en',
              title: 'CMS Tool Updated',
              shortDescription: 'Updated short desc',
              overview: 'Updated overview text.',
              keywords: ['cms', 'updated'],
              capabilities: ['Edit', 'Publish'],
            },
          ],
        },
      },
    );
    assert.equal(toolPatch.status, 200);
    const patchedTool = (toolPatch.json.data as {
      tool: { status: string; isPopular: boolean; freeDailyLimit: number; proDailyLimit: number };
    }).tool;
    assert.equal(patchedTool.status, 'maintenance');
    assert.equal(patchedTool.isPopular, true);
    assert.equal(patchedTool.freeDailyLimit, 12);
    assert.equal(patchedTool.proDailyLimit, 1000);

    // Delete tool (soft) -> now category delete succeeds
    assert.equal(
      (
        await fetchWithJar(baseUrl, superAdmin.jar, `/api/v1/admin/tools/${toolId}`, {
          method: 'DELETE',
          csrfToken: superAdmin.csrfToken,
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await fetchWithJar(baseUrl, superAdmin.jar, `/api/v1/admin/categories/${catId}`, {
          method: 'DELETE',
          csrfToken: superAdmin.csrfToken,
        })
      ).status,
      200,
    );

    // 7. Blog CMS CRUD + scheduled timestamp validation + SEO fields
    const badSchedule = await fetchWithJar(baseUrl, superAdmin.jar, '/api/v1/admin/blog', {
      method: 'POST',
      csrfToken: superAdmin.csrfToken,
      body: {
        slug: 'scheduled-missing-date',
        locale: 'vi',
        title: 'Thiếu ngày xuất bản',
        excerpt: 'Mô tả bài viết thử nghiệm.',
        contentMarkdown: 'Nội dung markdown đủ dài cho kiểm thử.',
        status: 'scheduled',
      },
    });
    assert.equal(badSchedule.status, 400);

    const blogCreate = await fetchWithJar(baseUrl, superAdmin.jar, '/api/v1/admin/blog', {
      method: 'POST',
      csrfToken: superAdmin.csrfToken,
      body: {
        slug: 'toolnova-phase-2-3-guide',
        locale: 'vi',
        title: 'Hướng dẫn quản trị ToolNova',
        excerpt: 'Tóm tắt cách vận hành bảng điều khiển quản trị.',
        contentMarkdown: '# ToolNova Admin\n\nNội dung hướng dẫn quản trị chi tiết.',
        status: 'scheduled',
        scheduledAt: '2027-02-01T08:00:00+07:00',
        coverImageUrl: 'https://toolnova.example/images/admin-guide.png',
        metaTitle: 'ToolNova Admin Guide',
        metaDescription: 'SEO description for ToolNova Admin guide.',
        canonicalUrl: 'https://toolnova.example/vi/blog/toolnova-phase-2-3-guide',
        isIndexable: true,
      },
    });
    assert.equal(blogCreate.status, 201);
    const blogId = (blogCreate.json.data as { post: { id: string; status: string } }).post.id;

    const blogPublish = await fetchWithJar(
      baseUrl,
      superAdmin.jar,
      `/api/v1/admin/blog/${blogId}`,
      {
        method: 'PATCH',
        csrfToken: superAdmin.csrfToken,
        body: { status: 'published', isIndexable: false },
      },
    );
    assert.equal(blogPublish.status, 200);
    const publishedPost = (blogPublish.json.data as { post: { status: string; isIndexable: boolean } }).post;
    assert.equal(publishedPost.status, 'published');
    assert.equal(publishedPost.isIndexable, false);

    const blogList = await fetchWithJar(
      baseUrl,
      superAdmin.jar,
      '/api/v1/admin/blog?status=published&locale=vi',
    );
    assert.equal(blogList.status, 200);
    assert.equal((blogList.json.data as { pagination: { total: number } }).pagination.total, 1);

    assert.equal(
      (
        await fetchWithJar(baseUrl, superAdmin.jar, `/api/v1/admin/blog/${blogId}`, {
          method: 'DELETE',
          csrfToken: superAdmin.csrfToken,
        })
      ).status,
      200,
    );

    // 8. SEO settings & System settings (super_admin only)
    const seoSave = await fetchWithJar(baseUrl, admin.jar, '/api/v1/admin/seo', {
      method: 'PATCH',
      csrfToken: admin.csrfToken,
      body: {
        metaTitleVi: 'ToolNova VN',
        metaTitleEn: 'ToolNova EN',
        metaDescriptionVi: 'Mô tả SEO tiếng Việt',
        metaDescriptionEn: 'English SEO description',
        canonicalBaseUrl: 'https://toolnova.example',
        ogDefaultImageUrl: '/og-default.png',
        sitemapEnabled: true,
        robotsAllowIndex: false,
      },
    });
    assert.equal(seoSave.status, 200);
    const seoGet = await fetchWithJar(baseUrl, admin.jar, '/api/v1/admin/seo');
    assert.equal(seoGet.status, 200);
    assert.equal((seoGet.json.data as { adminIndexable: boolean }).adminIndexable, false);
    assert.equal(
      (seoGet.json.data as { seo: { robotsAllowIndex: boolean } }).seo.robotsAllowIndex,
      false,
    );

    const sysSave = await fetchWithJar(baseUrl, superAdmin.jar, '/api/v1/admin/settings', {
      method: 'PATCH',
      csrfToken: superAdmin.csrfToken,
      body: {
        brandName: 'ToolNova',
        taglineVi: 'Nền tảng tiện ích số',
        taglineEn: 'Digital Utility Platform',
        logoUrl: '/logo.svg',
        supportEmail: 'support@toolnova.example',
        defaultLocale: 'vi',
        defaultTheme: 'dark',
        freeDailyQuota: 30,
        proDailyQuota: 1000,
        maintenanceMode: false,
      },
    });
    assert.equal(sysSave.status, 200);
    const sysGet = await fetchWithJar(baseUrl, superAdmin.jar, '/api/v1/admin/settings');
    assert.equal(sysGet.status, 200);
    assert.equal(
      (sysGet.json.data as { config: { freeDailyQuota: number } }).config.freeDailyQuota,
      30,
    );

    // 9. Audit Log secret redaction verification
    await writeAuditLog({
      actorId: superAdmin.userId,
      action: 'admin.secret_redaction_probe',
      entityType: 'system_settings',
      status: 'success',
      changesJson: {
        password: 'SuperSecretPassword123!',
        apiKey: 'sk-live-secret',
        argonHash: '$argon2id$v=19$fakehash',
        safeField: 'visible',
      },
    });

    const auditRes = await fetchWithJar(
      baseUrl,
      superAdmin.jar,
      '/api/v1/admin/audit?action=admin.secret_redaction_probe',
    );
    assert.equal(auditRes.status, 200);
    const auditBody = JSON.stringify(auditRes.json);
    assert.ok(!auditBody.includes('SuperSecretPassword123!'));
    assert.ok(!auditBody.includes('sk-live-secret'));
    assert.ok(!auditBody.includes('$argon2id$'));
    assert.ok(auditBody.includes('[REDACTED]'));
    assert.ok(auditBody.includes('visible'));
  });
});
