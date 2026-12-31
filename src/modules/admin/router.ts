import { Router, type Request } from 'express';
import { dbQuery } from '../../../database/client';
import {
  adminAuditQuerySchema,
  adminBlogPostCreateSchema,
  adminBlogPostPatchSchema,
  adminBlogQuerySchema,
  adminCategoryPatchSchema,
  adminRoleUpdateSchema,
  adminSeoSettingsSchema,
  adminSystemSettingsSchema,
  adminToolCreateSchema,
  adminToolPatchSchema,
  adminUsersQuerySchema,
  adminUserStatusUpdateSchema,
  categoryInputSchema,
  uuidParamSchema,
} from '../../schemas';
import { writeAuditLog } from '../analytics/repository';
import { invalidateSeoCache } from '../seo/service';
import {
  sendError,
  sendSuccess,
  validateBody,
  validateParams,
  validateQuery,
} from '../shared/http';
import { asyncHandler } from '../shared/middleware';
import { getClientIp } from '../shared/rateLimit';
import { type AuthenticatedRequest, requireCsrf, requireRole } from '../shared/rbac';
import {
  createAdminBlogPost,
  createAdminCategory,
  createAdminTool,
  deleteAdminBlogPost,
  deleteAdminCategory,
  deleteAdminTool,
  getAdminOverviewStats,
  getAdminSeoSettings,
  getAdminSystemSettingsStructured,
  getAdminUserDetail,
  listAdminAuditLogs,
  listAdminBlogPosts,
  listAdminUsersPaginated,
  listAllAdminCategories,
  listAllAdminTools,
  saveAdminSeoSettings,
  saveAdminSystemSettings,
  updateAdminBlogPost,
  updateAdminCategory,
  updateAdminTool,
  updateUserRoleSafely,
  updateUserStatusSafely,
} from './repository';

export const adminRouter = Router();

// Enforce server-side authentication and admin/super_admin RBAC on every admin API route.
adminRouter.use(requireRole(['admin', 'super_admin']));

function reqMeta(req: Request) {
  return {
    requestId: (req as Request & { requestId?: string }).requestId,
    ipAddress: getClientIp(req),
    userAgent:
      typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'].slice(0, 300) : '',
  };
}

async function auditAdmin(
  req: Request,
  input: {
    action: string;
    entityType: string;
    entityId?: string | null;
    status?: 'success' | 'failure' | 'denied';
    changesJson?: Record<string, unknown>;
  },
): Promise<void> {
  const auth = (req as AuthenticatedRequest).auth;
  const meta = reqMeta(req);
  try {
    await writeAuditLog({
      actorId: auth?.userId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      status: input.status ?? 'success',
      changesJson: input.changesJson,
    });
  } catch {
    // Do not fail completed admin operations if audit write encounters a transient issue.
  }
}

// ---------- 1. DASHBOARD ----------
adminRouter.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const stats = await getAdminOverviewStats();
    sendSuccess(req, res, stats);
  }),
);

// ---------- 2. USER MANAGEMENT ----------
adminRouter.get(
  '/users',
  validateQuery(adminUsersQuerySchema),
  asyncHandler(async (req, res) => {
    const query = res.locals.query as ReturnType<typeof adminUsersQuerySchema.parse>;
    const result = await listAdminUsersPaginated(query);
    sendSuccess(req, res, result);
  }),
);

adminRouter.get(
  '/users/:id',
  validateParams(uuidParamSchema),
  asyncHandler(async (req, res) => {
    const { id } = res.locals.params as { id: string };
    const user = await getAdminUserDetail(id);
    if (!user) {
      sendError(req, res, 404, 'USER_NOT_FOUND', 'User account was not found.');
      return;
    }
    sendSuccess(req, res, { user });
  }),
);

// Lock / unlock user account (admin can manage `user` role only; super_admin protects last active super_admin).
adminRouter.patch(
  '/users/:id/status',
  requireCsrf,
  validateParams(uuidParamSchema),
  validateBody(adminUserStatusUpdateSchema),
  asyncHandler(async (req, res) => {
    const auth = (req as AuthenticatedRequest).auth!;
    const { id } = res.locals.params as { id: string };
    const body = res.locals.body as { status: 'active' | 'suspended'; reason?: string };

    const updated = await updateUserStatusSafely({
      actorId: auth.userId,
      actorRole: auth.role,
      targetUserId: id,
      status: body.status,
    });

    await auditAdmin(req, {
      action: body.status === 'suspended' ? 'admin.user_locked' : 'admin.user_unlocked',
      entityType: 'profiles',
      entityId: id,
      changesJson: { newStatus: body.status, reason: body.reason ?? '' },
    });

    sendSuccess(req, res, { user: updated });
  }),
);

// Super Admin ONLY: change a user's RBAC role with transactional last-super_admin protection.
adminRouter.patch(
  '/users/:id/role',
  requireCsrf,
  requireRole(['super_admin']),
  validateParams(uuidParamSchema),
  validateBody(adminRoleUpdateSchema),
  asyncHandler(async (req, res) => {
    const auth = (req as AuthenticatedRequest).auth!;
    const params = res.locals.params as { id: string };
    const body = res.locals.body as { role: 'user' | 'admin' | 'super_admin' };

    if (params.id === auth.userId && body.role !== 'super_admin') {
      sendError(
        req,
        res,
        400,
        'CANNOT_DEMOTE_SELF',
        'Super admins cannot remove their own super_admin role.',
      );
      return;
    }

    const updated = await updateUserRoleSafely(params.id, body.role);
    await auditAdmin(req, {
      action: 'admin.user_role_updated',
      entityType: 'profiles',
      entityId: params.id,
      changesJson: { newRole: body.role },
    });

    sendSuccess(req, res, { user: updated });
  }),
);

// ---------- 3. CATEGORIES & TOOLS MANAGEMENT ----------
adminRouter.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const categories = await listAllAdminCategories();
    sendSuccess(req, res, { categories });
  }),
);

adminRouter.post(
  '/categories',
  requireCsrf,
  validateBody(categoryInputSchema),
  asyncHandler(async (req, res) => {
    const body = res.locals.body as ReturnType<typeof categoryInputSchema.parse>;
    const category = await createAdminCategory(body);
    invalidateSeoCache();
    await auditAdmin(req, {
      action: 'admin.category_created',
      entityType: 'categories',
      entityId: category.id,
      changesJson: { slug: category.slug, nameVi: category.nameVi, nameEn: category.nameEn },
    });
    sendSuccess(req, res, { category }, 201);
  }),
);

adminRouter.patch(
  '/categories/:id',
  requireCsrf,
  validateParams(uuidParamSchema),
  validateBody(adminCategoryPatchSchema),
  asyncHandler(async (req, res) => {
    const { id } = res.locals.params as { id: string };
    const patch = res.locals.body as ReturnType<typeof adminCategoryPatchSchema.parse>;
    const category = await updateAdminCategory(id, patch);
    if (!category) {
      sendError(req, res, 404, 'CATEGORY_NOT_FOUND', 'Category was not found.');
      return;
    }
    invalidateSeoCache();
    await auditAdmin(req, {
      action: 'admin.category_updated',
      entityType: 'categories',
      entityId: id,
      changesJson: { slug: category.slug, isActive: category.isActive },
    });
    sendSuccess(req, res, { category });
  }),
);

adminRouter.delete(
  '/categories/:id',
  requireCsrf,
  validateParams(uuidParamSchema),
  asyncHandler(async (req, res) => {
    const { id } = res.locals.params as { id: string };
    await deleteAdminCategory(id);
    invalidateSeoCache();
    await auditAdmin(req, {
      action: 'admin.category_deleted',
      entityType: 'categories',
      entityId: id,
    });
    sendSuccess(req, res, { deleted: true, id });
  }),
);

adminRouter.get(
  '/tools',
  asyncHandler(async (req, res) => {
    const tools = await listAllAdminTools();
    sendSuccess(req, res, { tools });
  }),
);

adminRouter.post(
  '/tools',
  requireCsrf,
  validateBody(adminToolCreateSchema),
  asyncHandler(async (req, res) => {
    const body = res.locals.body as ReturnType<typeof adminToolCreateSchema.parse>;
    const tool = await createAdminTool(body);
    invalidateSeoCache();
    await auditAdmin(req, {
      action: 'admin.tool_created',
      entityType: 'tools',
      entityId: tool.id,
      changesJson: { slug: tool.slug, tier: tool.tier, status: tool.status },
    });
    sendSuccess(req, res, { tool }, 201);
  }),
);

adminRouter.patch(
  '/tools/:id',
  requireCsrf,
  validateParams(uuidParamSchema),
  validateBody(adminToolPatchSchema),
  asyncHandler(async (req, res) => {
    const { id } = res.locals.params as { id: string };
    const patch = res.locals.body as ReturnType<typeof adminToolPatchSchema.parse>;
    const tool = await updateAdminTool(id, patch);
    if (!tool) {
      sendError(req, res, 404, 'TOOL_NOT_FOUND', 'Tool was not found.');
      return;
    }
    invalidateSeoCache();
    await auditAdmin(req, {
      action: 'admin.tool_updated',
      entityType: 'tools',
      entityId: id,
      changesJson: {
        slug: tool.slug,
        status: tool.status,
        tier: tool.tier,
        isFeatured: tool.isFeatured,
        isPopular: tool.isPopular,
        freeDailyLimit: tool.freeDailyLimit,
        proDailyLimit: tool.proDailyLimit,
      },
    });
    sendSuccess(req, res, { tool });
  }),
);

adminRouter.delete(
  '/tools/:id',
  requireCsrf,
  validateParams(uuidParamSchema),
  asyncHandler(async (req, res) => {
    const { id } = res.locals.params as { id: string };
    const deleted = await deleteAdminTool(id);
    if (!deleted) {
      sendError(req, res, 404, 'TOOL_NOT_FOUND', 'Tool was not found.');
      return;
    }
    invalidateSeoCache();
    await auditAdmin(req, {
      action: 'admin.tool_deleted',
      entityType: 'tools',
      entityId: id,
    });
    sendSuccess(req, res, { deleted: true, id });
  }),
);

// ---------- 4. BLOG CMS ----------
adminRouter.get('/content', (_req, res) => {
  sendSuccess(_req, res, { module: 'content', status: 'ready' });
});

adminRouter.get(
  '/blog',
  validateQuery(adminBlogQuerySchema),
  asyncHandler(async (req, res) => {
    const query = res.locals.query as ReturnType<typeof adminBlogQuerySchema.parse>;
    const result = await listAdminBlogPosts(query);
    sendSuccess(req, res, result);
  }),
);

adminRouter.post(
  '/blog',
  requireCsrf,
  validateBody(adminBlogPostCreateSchema),
  asyncHandler(async (req, res) => {
    const auth = (req as AuthenticatedRequest).auth!;
    const body = res.locals.body as ReturnType<typeof adminBlogPostCreateSchema.parse>;
    const post = await createAdminBlogPost(auth.userId, body);
    invalidateSeoCache();
    await auditAdmin(req, {
      action: 'admin.blog_created',
      entityType: 'blog_posts',
      entityId: post.id,
      changesJson: { slug: post.slug, locale: post.locale, status: post.status },
    });
    sendSuccess(req, res, { post }, 201);
  }),
);

adminRouter.patch(
  '/blog/:id',
  requireCsrf,
  validateParams(uuidParamSchema),
  validateBody(adminBlogPostPatchSchema),
  asyncHandler(async (req, res) => {
    const { id } = res.locals.params as { id: string };
    const patch = res.locals.body as ReturnType<typeof adminBlogPostPatchSchema.parse>;
    const post = await updateAdminBlogPost(id, patch);
    if (!post) {
      sendError(req, res, 404, 'BLOG_POST_NOT_FOUND', 'Blog post was not found.');
      return;
    }
    invalidateSeoCache();
    await auditAdmin(req, {
      action: 'admin.blog_updated',
      entityType: 'blog_posts',
      entityId: id,
      changesJson: { slug: post.slug, status: post.status, isIndexable: post.isIndexable },
    });
    sendSuccess(req, res, { post });
  }),
);

adminRouter.delete(
  '/blog/:id',
  requireCsrf,
  validateParams(uuidParamSchema),
  asyncHandler(async (req, res) => {
    const { id } = res.locals.params as { id: string };
    const deleted = await deleteAdminBlogPost(id);
    if (!deleted) {
      sendError(req, res, 404, 'BLOG_POST_NOT_FOUND', 'Blog post was not found.');
      return;
    }
    invalidateSeoCache();
    await auditAdmin(req, {
      action: 'admin.blog_deleted',
      entityType: 'blog_posts',
      entityId: id,
    });
    sendSuccess(req, res, { deleted: true, id });
  }),
);

// ---------- 5. SEO MANAGEMENT ----------
adminRouter.get(
  '/seo',
  asyncHandler(async (req, res) => {
    const seo = await getAdminSeoSettings();
    sendSuccess(req, res, { module: 'seo', adminIndexable: false, seo });
  }),
);

adminRouter.patch(
  '/seo',
  requireCsrf,
  validateBody(adminSeoSettingsSchema),
  asyncHandler(async (req, res) => {
    const auth = (req as AuthenticatedRequest).auth!;
    const body = res.locals.body as ReturnType<typeof adminSeoSettingsSchema.parse>;
    const seo = await saveAdminSeoSettings(auth.userId, body);
    invalidateSeoCache();
    await auditAdmin(req, {
      action: 'admin.seo_updated',
      entityType: 'system_settings',
      changesJson: {
        sitemapEnabled: seo.sitemapEnabled,
        robotsAllowIndex: seo.robotsAllowIndex,
        canonicalBaseUrl: seo.canonicalBaseUrl,
      },
    });
    sendSuccess(req, res, { seo });
  }),
);

// ---------- 6. SYSTEM SETTINGS (SUPER_ADMIN ONLY) ----------
adminRouter.get(
  '/settings',
  requireRole(['super_admin']),
  asyncHandler(async (req, res) => {
    const [config, rowsRes] = await Promise.all([
      getAdminSystemSettingsStructured(),
      dbQuery<{
        setting_key: string;
        setting_group: string;
        setting_value: unknown;
        is_public: boolean;
      }>(
        `SELECT setting_key, setting_group, setting_value, is_public
         FROM public.system_settings
         ORDER BY setting_group ASC, setting_key ASC`,
      ),
    ]);
    sendSuccess(req, res, { config, settings: rowsRes.rows });
  }),
);

adminRouter.patch(
  '/settings',
  requireCsrf,
  requireRole(['super_admin']),
  validateBody(adminSystemSettingsSchema),
  asyncHandler(async (req, res) => {
    const auth = (req as AuthenticatedRequest).auth!;
    const body = res.locals.body as ReturnType<typeof adminSystemSettingsSchema.parse>;
    const config = await saveAdminSystemSettings(auth.userId, body);
    await auditAdmin(req, {
      action: 'admin.system_settings_updated',
      entityType: 'system_settings',
      changesJson: {
        brandName: config.brandName,
        defaultLocale: config.defaultLocale,
        defaultTheme: config.defaultTheme,
        freeDailyQuota: config.freeDailyQuota,
        proDailyQuota: config.proDailyQuota,
        maintenanceMode: config.maintenanceMode,
      },
    });
    sendSuccess(req, res, { config });
  }),
);

// ---------- 7. AUDIT LOGS ----------
adminRouter.get(
  '/audit',
  validateQuery(adminAuditQuerySchema),
  asyncHandler(async (req, res) => {
    const query = res.locals.query as ReturnType<typeof adminAuditQuerySchema.parse>;
    const result = await listAdminAuditLogs(query);
    sendSuccess(req, res, result);
  }),
);
