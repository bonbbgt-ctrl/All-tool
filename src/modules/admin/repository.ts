import { dbQuery, withTransaction } from '../../../database/client';
import type {
  AdminAuditQueryInput,
  AdminBlogPostCreateInput,
  AdminBlogPostPatchInput,
  AdminBlogQueryInput,
  AdminCategoryPatchInput,
  AdminSeoSettingsInput,
  AdminSystemSettingsInput,
  AdminToolCreateInput,
  AdminToolPatchInput,
  AdminUsersQueryInput,
  CategoryInput,
} from '../../schemas';
import type { AdminUserSummary, Locale, RoleCode, ToolStatus, ToolTier } from '../../types';
import { sanitizeAuditRecord } from '../shared/auditSanitizer';
import { AppError, ConflictError, mapDatabaseError, NotFoundError } from '../shared/errors';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminOverviewStats {
  toolsCount: number;
  activeToolsCount: number;
  categoriesCount: number;
  usersCount: number;
  newUsersLast30d: number;
  totalUsageEvents: number;
  freeUsersCount: number;
  proUsersCount: number;
  blogPostsCount: number;
  publishedBlogCount: number;
  growthSeries: Array<{
    date: string;
    newUsers: number;
    toolUsage: number;
  }>;
}

export interface AdminUserDetail extends AdminUserSummary {
  preferredLocale: Locale;
  preferredTheme: 'light' | 'dark' | 'system';
  emailVerifiedAt: string | null;
  activeSessionsCount: number;
  usageCount: number;
  recentAudit: Array<{
    id: string;
    action: string;
    entityType: string;
    status: string;
    ipAddress: string | null;
    createdAt: string;
    changes: Record<string, unknown>;
  }>;
  recentUsage: Array<{
    id: string;
    toolSlug: string;
    action: string;
    locale: string;
    status: string;
    createdAt: string;
  }>;
}

export interface AdminCategoryRecord {
  id: string;
  slug: string;
  iconName: string;
  nameVi: string;
  nameEn: string;
  descriptionVi: string;
  descriptionEn: string;
  sortOrder: number;
  isActive: boolean;
  toolCount: number;
}

export interface AdminToolRecord {
  id: string;
  categoryId: string;
  categorySlug: string;
  slug: string;
  iconName: string;
  tier: ToolTier;
  status: ToolStatus;
  isFeatured: boolean;
  isPopular: boolean;
  isNew: boolean;
  freeDailyLimit: number | null;
  proDailyLimit: number | null;
  usageCount: number;
  usageLabelVi: string | null;
  usageLabelEn: string | null;
  sortOrder: number;
  translations: Record<
    Locale,
    {
      title: string;
      shortDescription: string;
      overview: string;
      metaTitle: string;
      metaDescription: string;
      keywords: string[];
      capabilities: string[];
      inputLabel: string;
      outputLabel: string;
    }
  >;
}

export interface AdminBlogPostRecord {
  id: string;
  slug: string;
  locale: Locale;
  categoryId: string | null;
  categorySlug: string | null;
  authorId: string | null;
  authorEmail: string | null;
  title: string;
  excerpt: string;
  contentMarkdown: string;
  coverImageUrl: string | null;
  readingTimeMinutes: number;
  status: 'draft' | 'scheduled' | 'published' | 'archived';
  publishedAt: string | null;
  scheduledAt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  ogImageUrl: string | null;
  isIndexable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAuditLogRow {
  id: string;
  actorId: string | null;
  actorEmail: string | null;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  requestId: string | null;
  ipAddress: string | null;
  status: string;
  changes: Record<string, unknown>;
  createdAt: string;
}

function iso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toISOString();
}

function paginationOf(total: number, page: number, limit: number): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  try {
    const [
      toolsRes,
      activeToolsRes,
      catsRes,
      usersRes,
      newUsersRes,
      usageRes,
      freeRes,
      proRes,
      blogsRes,
      pubBlogsRes,
      seriesRes,
    ] = await Promise.all([
      dbQuery<{ cnt: number }>('SELECT COUNT(*)::int AS cnt FROM public.tools WHERE deleted_at IS NULL'),
      dbQuery<{ cnt: number }>(
        "SELECT COUNT(*)::int AS cnt FROM public.tools WHERE deleted_at IS NULL AND status = 'active'",
      ),
      dbQuery<{ cnt: number }>(
        'SELECT COUNT(*)::int AS cnt FROM public.categories WHERE deleted_at IS NULL',
      ),
      dbQuery<{ cnt: number }>(
        'SELECT COUNT(*)::int AS cnt FROM public.profiles WHERE deleted_at IS NULL',
      ),
      dbQuery<{ cnt: number }>(
        "SELECT COUNT(*)::int AS cnt FROM public.profiles WHERE deleted_at IS NULL AND created_at >= NOW() - INTERVAL '30 days'",
      ),
      dbQuery<{ cnt: number }>('SELECT COUNT(*)::int AS cnt FROM public.tool_usage'),
      dbQuery<{ cnt: number }>(
        "SELECT COUNT(*)::int AS cnt FROM public.profiles WHERE deleted_at IS NULL AND plan_tier = 'free'",
      ),
      dbQuery<{ cnt: number }>(
        "SELECT COUNT(*)::int AS cnt FROM public.profiles WHERE deleted_at IS NULL AND plan_tier IN ('pro', 'team')",
      ),
      dbQuery<{ cnt: number }>(
        'SELECT COUNT(*)::int AS cnt FROM public.blog_posts WHERE deleted_at IS NULL',
      ),
      dbQuery<{ cnt: number }>(
        "SELECT COUNT(*)::int AS cnt FROM public.blog_posts WHERE deleted_at IS NULL AND status = 'published'",
      ),
      dbQuery<{ day: string; new_users: number; tool_usage: number }>(
        `WITH days AS (
           SELECT generate_series(
             DATE_TRUNC('day', NOW()) - INTERVAL '13 days',
             DATE_TRUNC('day', NOW()),
             INTERVAL '1 day'
           ) AS day
         ),
         u AS (
           SELECT DATE_TRUNC('day', created_at) AS day, COUNT(*)::int AS cnt
           FROM public.profiles
           WHERE deleted_at IS NULL AND created_at >= DATE_TRUNC('day', NOW()) - INTERVAL '13 days'
           GROUP BY 1
         ),
         t AS (
           SELECT DATE_TRUNC('day', created_at) AS day, COUNT(*)::int AS cnt
           FROM public.tool_usage
           WHERE created_at >= DATE_TRUNC('day', NOW()) - INTERVAL '13 days'
           GROUP BY 1
         )
         SELECT TO_CHAR(d.day, 'YYYY-MM-DD') AS day,
                COALESCE(u.cnt, 0)::int AS new_users,
                COALESCE(t.cnt, 0)::int AS tool_usage
         FROM days d
         LEFT JOIN u ON u.day = d.day
         LEFT JOIN t ON t.day = d.day
         ORDER BY d.day ASC`,
      ),
    ]);

    return {
      toolsCount: Number(toolsRes.rows[0]?.cnt ?? 0),
      activeToolsCount: Number(activeToolsRes.rows[0]?.cnt ?? 0),
      categoriesCount: Number(catsRes.rows[0]?.cnt ?? 0),
      usersCount: Number(usersRes.rows[0]?.cnt ?? 0),
      newUsersLast30d: Number(newUsersRes.rows[0]?.cnt ?? 0),
      totalUsageEvents: Number(usageRes.rows[0]?.cnt ?? 0),
      freeUsersCount: Number(freeRes.rows[0]?.cnt ?? 0),
      proUsersCount: Number(proRes.rows[0]?.cnt ?? 0),
      blogPostsCount: Number(blogsRes.rows[0]?.cnt ?? 0),
      publishedBlogCount: Number(pubBlogsRes.rows[0]?.cnt ?? 0),
      growthSeries: seriesRes.rows.map((r) => ({
        date: r.day,
        newUsers: Number(r.new_users ?? 0),
        toolUsage: Number(r.tool_usage ?? 0),
      })),
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to load dashboard statistics.');
  }
}

export async function listAdminUsersPaginated(
  query: AdminUsersQueryInput,
): Promise<{ users: AdminUserSummary[]; pagination: PaginationMeta }> {
  try {
    const conditions: string[] = ['p.deleted_at IS NULL'];
    const values: unknown[] = [];

    if (query.q && query.q.trim()) {
      values.push(`%${query.q.trim()}%`);
      const idx = values.length;
      conditions.push(`(p.email ILIKE $${idx} OR p.full_name ILIKE $${idx})`);
    }
    if (query.role) {
      values.push(query.role);
      conditions.push(`r.code = $${values.length}`);
    }
    if (query.status) {
      values.push(query.status);
      conditions.push(`p.status = $${values.length}`);
    }

    const where = conditions.join(' AND ');
    const countRes = await dbQuery<{ total: number }>(
      `SELECT COUNT(*)::int AS total
       FROM public.profiles p
       INNER JOIN public.roles r ON r.id = p.role_id
       WHERE ${where}`,
      values,
    );
    const total = Number(countRes.rows[0]?.total ?? 0);
    const offset = (query.page - 1) * query.limit;

    const listValues = [...values, query.limit, offset];
    const rowsRes = await dbQuery<{
      id: string;
      email: string;
      full_name: string;
      role_code: RoleCode;
      plan_tier: 'free' | 'pro' | 'team';
      status: 'active' | 'invited' | 'suspended';
      email_verified_at: Date | string | null;
      last_login_at: Date | string | null;
      created_at: Date | string;
    }>(
      `SELECT p.id, p.email, p.full_name, r.code AS role_code, p.plan_tier,
              p.status, p.email_verified_at, p.last_login_at, p.created_at
       FROM public.profiles p
       INNER JOIN public.roles r ON r.id = p.role_id
       WHERE ${where}
       ORDER BY p.created_at DESC
       LIMIT $${listValues.length - 1} OFFSET $${listValues.length}`,
      listValues,
    );

    return {
      users: rowsRes.rows.map((r) => ({
        id: r.id,
        email: r.email,
        fullName: r.full_name,
        role: r.role_code,
        planTier: r.plan_tier,
        status: r.status,
        emailVerified: Boolean(r.email_verified_at),
        lastLoginAt: iso(r.last_login_at),
        createdAt: iso(r.created_at) ?? '',
      })),
      pagination: paginationOf(total, query.page, query.limit),
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to list users.');
  }
}

export async function getAdminUserDetail(userId: string): Promise<AdminUserDetail | null> {
  try {
    const userRes = await dbQuery<{
      id: string;
      email: string;
      full_name: string;
      role_code: RoleCode;
      plan_tier: 'free' | 'pro' | 'team';
      status: 'active' | 'invited' | 'suspended';
      preferred_locale: Locale;
      preferred_theme: 'light' | 'dark' | 'system';
      email_verified_at: Date | string | null;
      last_login_at: Date | string | null;
      created_at: Date | string;
    }>(
      `SELECT p.id, p.email, p.full_name, r.code AS role_code, p.plan_tier,
              p.status, p.preferred_locale, p.preferred_theme,
              p.email_verified_at, p.last_login_at, p.created_at
       FROM public.profiles p
       INNER JOIN public.roles r ON r.id = p.role_id
       WHERE p.id = $1 AND p.deleted_at IS NULL
       LIMIT 1`,
      [userId],
    );
    const u = userRes.rows[0];
    if (!u) return null;

    const [sessionsRes, usageCountRes, auditRes, usageRes] = await Promise.all([
      dbQuery<{ cnt: number }>(
        `SELECT COUNT(*)::int AS cnt FROM public.user_sessions
         WHERE profile_id = $1 AND revoked_at IS NULL AND expires_at > NOW()`,
        [userId],
      ),
      dbQuery<{ cnt: number }>(
        'SELECT COUNT(*)::int AS cnt FROM public.tool_usage WHERE profile_id = $1',
        [userId],
      ),
      dbQuery<{
        id: string;
        action: string;
        entity_type: string;
        status: string;
        ip_address: string | null;
        created_at: Date | string;
        changes_json: Record<string, unknown> | null;
      }>(
        `SELECT id, action, entity_type, status, ip_address, created_at, changes_json
         FROM public.audit_logs
         WHERE actor_id = $1 OR (entity_type = 'profiles' AND entity_id = $1)
         ORDER BY created_at DESC
         LIMIT 20`,
        [userId],
      ),
      dbQuery<{
        id: string;
        tool_slug: string;
        action: string;
        locale: string;
        status: string;
        created_at: Date | string;
      }>(
        `SELECT u.id, t.slug AS tool_slug, u.action, u.locale, u.status, u.created_at
         FROM public.tool_usage u
         INNER JOIN public.tools t ON t.id = u.tool_id
         WHERE u.profile_id = $1
         ORDER BY u.created_at DESC
         LIMIT 15`,
        [userId],
      ),
    ]);

    return {
      id: u.id,
      email: u.email,
      fullName: u.full_name,
      role: u.role_code,
      planTier: u.plan_tier,
      status: u.status,
      preferredLocale: u.preferred_locale,
      preferredTheme: u.preferred_theme,
      emailVerified: Boolean(u.email_verified_at),
      emailVerifiedAt: iso(u.email_verified_at),
      lastLoginAt: iso(u.last_login_at),
      createdAt: iso(u.created_at) ?? '',
      activeSessionsCount: Number(sessionsRes.rows[0]?.cnt ?? 0),
      usageCount: Number(usageCountRes.rows[0]?.cnt ?? 0),
      recentAudit: auditRes.rows.map((a) => ({
        id: a.id,
        action: a.action,
        entityType: a.entity_type,
        status: a.status,
        ipAddress: a.ip_address,
        createdAt: iso(a.created_at) ?? '',
        changes: sanitizeAuditRecord(a.changes_json ?? {}),
      })),
      recentUsage: usageRes.rows.map((r) => ({
        id: r.id,
        toolSlug: r.tool_slug,
        action: r.action,
        locale: r.locale,
        status: r.status,
        createdAt: iso(r.created_at) ?? '',
      })),
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to load user details.');
  }
}

export async function updateUserRoleSafely(
  targetUserId: string,
  newRole: RoleCode,
): Promise<AdminUserSummary> {
  try {
    return await withTransaction(async (tx) => {
      const targetRes = await tx.query<{
        id: string;
        role_code: RoleCode;
        status: 'active' | 'invited' | 'suspended';
      }>(
        `SELECT p.id, r.code AS role_code, p.status
         FROM public.profiles p
         INNER JOIN public.roles r ON r.id = p.role_id
         WHERE p.id = $1 AND p.deleted_at IS NULL
         FOR UPDATE`,
        [targetUserId],
      );
      const target = targetRes.rows[0];
      if (!target) {
        throw new NotFoundError('USER_NOT_FOUND', 'Target user was not found.');
      }

      if (target.role_code === 'super_admin' && newRole !== 'super_admin') {
        const superAdminsRes = await tx.query<{ id: string }>(
          `SELECT p.id
           FROM public.profiles p
           INNER JOIN public.roles r ON r.id = p.role_id
           WHERE r.code = 'super_admin' AND p.deleted_at IS NULL AND p.status = 'active'
           FOR UPDATE`,
        );
        if (superAdminsRes.rows.length <= 1) {
          throw new AppError(
            400,
            'CANNOT_REMOVE_LAST_SUPER_ADMIN',
            'Cannot demote the last active super_admin account.',
          );
        }
      }

      const roleRes = await tx.query<{ id: string }>(
        'SELECT id FROM public.roles WHERE code = $1 AND deleted_at IS NULL LIMIT 1',
        [newRole],
      );
      if (!roleRes.rows[0]) {
        throw new NotFoundError('ROLE_NOT_FOUND', 'Requested role does not exist.');
      }

      await tx.query('UPDATE public.profiles SET role_id = $2 WHERE id = $1', [
        targetUserId,
        roleRes.rows[0].id,
      ]);

      const reloaded = await tx.query<{
        id: string;
        email: string;
        full_name: string;
        role_code: RoleCode;
        plan_tier: 'free' | 'pro' | 'team';
        status: 'active' | 'invited' | 'suspended';
        email_verified_at: Date | string | null;
        last_login_at: Date | string | null;
        created_at: Date | string;
      }>(
        `SELECT p.id, p.email, p.full_name, r.code AS role_code, p.plan_tier,
                p.status, p.email_verified_at, p.last_login_at, p.created_at
         FROM public.profiles p
         INNER JOIN public.roles r ON r.id = p.role_id
         WHERE p.id = $1`,
        [targetUserId],
      );
      const r = reloaded.rows[0];
      return {
        id: r.id,
        email: r.email,
        fullName: r.full_name,
        role: r.role_code,
        planTier: r.plan_tier,
        status: r.status,
        emailVerified: Boolean(r.email_verified_at),
        lastLoginAt: iso(r.last_login_at),
        createdAt: iso(r.created_at) ?? '',
      };
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw mapDatabaseError(error, 'Failed to update user role.');
  }
}

export async function updateUserStatusSafely(input: {
  actorId: string;
  actorRole: RoleCode;
  targetUserId: string;
  status: 'active' | 'suspended';
}): Promise<AdminUserSummary> {
  try {
    return await withTransaction(async (tx) => {
      const targetRes = await tx.query<{
        id: string;
        role_code: RoleCode;
        status: 'active' | 'invited' | 'suspended';
      }>(
        `SELECT p.id, r.code AS role_code, p.status
         FROM public.profiles p
         INNER JOIN public.roles r ON r.id = p.role_id
         WHERE p.id = $1 AND p.deleted_at IS NULL
         FOR UPDATE`,
        [input.targetUserId],
      );
      const target = targetRes.rows[0];
      if (!target) {
        throw new NotFoundError('USER_NOT_FOUND', 'Target user was not found.');
      }

      if (input.targetUserId === input.actorId && input.status === 'suspended') {
        throw new AppError(400, 'CANNOT_SUSPEND_SELF', 'You cannot suspend your own account.');
      }

      if (input.actorRole !== 'super_admin' && target.role_code !== 'user') {
        throw new AppError(
          403,
          'FORBIDDEN',
          'Only super_admin can lock or unlock admin accounts.',
        );
      }

      if (target.role_code === 'super_admin' && input.status === 'suspended') {
        const superAdminsRes = await tx.query<{ id: string }>(
          `SELECT p.id
           FROM public.profiles p
           INNER JOIN public.roles r ON r.id = p.role_id
           WHERE r.code = 'super_admin' AND p.deleted_at IS NULL AND p.status = 'active'
           FOR UPDATE`,
        );
        if (superAdminsRes.rows.length <= 1) {
          throw new AppError(
            400,
            'CANNOT_SUSPEND_LAST_SUPER_ADMIN',
            'Cannot suspend the last active super_admin account.',
          );
        }
      }

      await tx.query('UPDATE public.profiles SET status = $2 WHERE id = $1', [
        input.targetUserId,
        input.status,
      ]);

      if (input.status === 'suspended') {
        await tx.query(
          'UPDATE public.user_sessions SET revoked_at = NOW() WHERE profile_id = $1 AND revoked_at IS NULL',
          [input.targetUserId],
        );
      }

      const reloaded = await tx.query<{
        id: string;
        email: string;
        full_name: string;
        role_code: RoleCode;
        plan_tier: 'free' | 'pro' | 'team';
        status: 'active' | 'invited' | 'suspended';
        email_verified_at: Date | string | null;
        last_login_at: Date | string | null;
        created_at: Date | string;
      }>(
        `SELECT p.id, p.email, p.full_name, r.code AS role_code, p.plan_tier,
                p.status, p.email_verified_at, p.last_login_at, p.created_at
         FROM public.profiles p
         INNER JOIN public.roles r ON r.id = p.role_id
         WHERE p.id = $1`,
        [input.targetUserId],
      );
      const r = reloaded.rows[0];
      return {
        id: r.id,
        email: r.email,
        fullName: r.full_name,
        role: r.role_code,
        planTier: r.plan_tier,
        status: r.status,
        emailVerified: Boolean(r.email_verified_at),
        lastLoginAt: iso(r.last_login_at),
        createdAt: iso(r.created_at) ?? '',
      };
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw mapDatabaseError(error, 'Failed to update user status.');
  }
}

export async function listAllAdminCategories(): Promise<AdminCategoryRecord[]> {
  try {
    const res = await dbQuery<{
      id: string;
      slug: string;
      icon_name: string;
      name_vi: string;
      name_en: string;
      description_vi: string;
      description_en: string;
      sort_order: number;
      is_active: boolean;
      tool_count: number;
    }>(
      `SELECT c.id, c.slug, c.icon_name, c.name_vi, c.name_en,
              c.description_vi, c.description_en, c.sort_order, c.is_active,
              COUNT(t.id)::int AS tool_count
       FROM public.categories c
       LEFT JOIN public.tools t ON t.category_id = c.id AND t.deleted_at IS NULL
       WHERE c.deleted_at IS NULL
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.name_en ASC`,
    );
    return res.rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      iconName: r.icon_name,
      nameVi: r.name_vi,
      nameEn: r.name_en,
      descriptionVi: r.description_vi,
      descriptionEn: r.description_en,
      sortOrder: r.sort_order,
      isActive: r.is_active,
      toolCount: Number(r.tool_count ?? 0),
    }));
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to load categories.');
  }
}

export async function createAdminCategory(input: CategoryInput): Promise<AdminCategoryRecord> {
  try {
    const res = await dbQuery<{
      id: string;
      slug: string;
      icon_name: string;
      name_vi: string;
      name_en: string;
      description_vi: string;
      description_en: string;
      sort_order: number;
      is_active: boolean;
    }>(
      `INSERT INTO public.categories (
         slug, icon_name, name_vi, name_en, description_vi, description_en, sort_order, is_active
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, slug, icon_name, name_vi, name_en, description_vi, description_en, sort_order, is_active`,
      [
        input.slug,
        input.iconName,
        input.nameVi,
        input.nameEn,
        input.descriptionVi,
        input.descriptionEn,
        input.sortOrder,
        input.isActive,
      ],
    );
    const r = res.rows[0];
    return {
      id: r.id,
      slug: r.slug,
      iconName: r.icon_name,
      nameVi: r.name_vi,
      nameEn: r.name_en,
      descriptionVi: r.description_vi,
      descriptionEn: r.description_en,
      sortOrder: r.sort_order,
      isActive: r.is_active,
      toolCount: 0,
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to create category.');
  }
}

export async function updateAdminCategory(
  id: string,
  patch: AdminCategoryPatchInput,
): Promise<AdminCategoryRecord | null> {
  try {
    const res = await dbQuery<{
      id: string;
      slug: string;
      icon_name: string;
      name_vi: string;
      name_en: string;
      description_vi: string;
      description_en: string;
      sort_order: number;
      is_active: boolean;
    }>(
      `UPDATE public.categories
       SET slug = COALESCE($2, slug),
           icon_name = COALESCE($3, icon_name),
           name_vi = COALESCE($4, name_vi),
           name_en = COALESCE($5, name_en),
           description_vi = COALESCE($6, description_vi),
           description_en = COALESCE($7, description_en),
           sort_order = COALESCE($8, sort_order),
           is_active = COALESCE($9, is_active)
       WHERE id = $1 AND deleted_at IS NULL
       RETURNING id, slug, icon_name, name_vi, name_en, description_vi, description_en, sort_order, is_active`,
      [
        id,
        patch.slug ?? null,
        patch.iconName ?? null,
        patch.nameVi ?? null,
        patch.nameEn ?? null,
        patch.descriptionVi ?? null,
        patch.descriptionEn ?? null,
        patch.sortOrder ?? null,
        patch.isActive ?? null,
      ],
    );
    const r = res.rows[0];
    if (!r) return null;
    const countRes = await dbQuery<{ cnt: number }>(
      'SELECT COUNT(*)::int AS cnt FROM public.tools WHERE category_id = $1 AND deleted_at IS NULL',
      [id],
    );
    return {
      id: r.id,
      slug: r.slug,
      iconName: r.icon_name,
      nameVi: r.name_vi,
      nameEn: r.name_en,
      descriptionVi: r.description_vi,
      descriptionEn: r.description_en,
      sortOrder: r.sort_order,
      isActive: r.is_active,
      toolCount: Number(countRes.rows[0]?.cnt ?? 0),
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to update category.');
  }
}

export async function deleteAdminCategory(id: string): Promise<void> {
  try {
    const toolsRes = await dbQuery<{ cnt: number }>(
      'SELECT COUNT(*)::int AS cnt FROM public.tools WHERE category_id = $1 AND deleted_at IS NULL',
      [id],
    );
    if (Number(toolsRes.rows[0]?.cnt ?? 0) > 0) {
      throw new ConflictError(
        'CATEGORY_IN_USE',
        'Move or delete tools in this category before deleting it.',
      );
    }
    const del = await dbQuery<{ id: string }>(
      'UPDATE public.categories SET deleted_at = NOW(), is_active = FALSE WHERE id = $1 AND deleted_at IS NULL RETURNING id',
      [id],
    );
    if ((del.rowCount ?? 0) === 0) {
      throw new NotFoundError('CATEGORY_NOT_FOUND', 'Category was not found.');
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw mapDatabaseError(error, 'Failed to delete category.');
  }
}

function emptyAdminToolTr() {
  return {
    title: '',
    shortDescription: '',
    overview: '',
    metaTitle: '',
    metaDescription: '',
    keywords: [] as string[],
    capabilities: [] as string[],
    inputLabel: '',
    outputLabel: '',
  };
}

export async function listAllAdminTools(): Promise<AdminToolRecord[]> {
  try {
    const res = await dbQuery<{
      id: string;
      category_id: string;
      category_slug: string;
      slug: string;
      icon_name: string;
      tier: ToolTier;
      status: ToolStatus;
      is_featured: boolean;
      is_popular: boolean;
      is_new: boolean;
      free_daily_limit: number | null;
      pro_daily_limit: number | null;
      usage_count: number;
      usage_label_vi: string | null;
      usage_label_en: string | null;
      sort_order: number;
    }>(
      `SELECT t.id, t.category_id, c.slug AS category_slug, t.slug, t.icon_name,
              t.tier, t.status, t.is_featured, t.is_popular, t.is_new,
              t.free_daily_limit, t.pro_daily_limit, t.usage_count,
              t.usage_label_vi, t.usage_label_en, t.sort_order
       FROM public.tools t
       INNER JOIN public.categories c ON c.id = t.category_id
       WHERE t.deleted_at IS NULL
       ORDER BY c.sort_order ASC, t.sort_order ASC, t.slug ASC
       LIMIT 200`,
    );

    if (res.rows.length === 0) return [];
    const ids = res.rows.map((r) => r.id);
    const trRes = await dbQuery<{
      tool_id: string;
      locale: Locale;
      title: string;
      short_description: string;
      overview: string;
      meta_title: string | null;
      meta_description: string | null;
      keywords: string[] | null;
      capabilities: string[] | null;
      input_label: string | null;
      output_label: string | null;
    }>(
      `SELECT tool_id, locale, title, short_description, overview, meta_title, meta_description,
              keywords, capabilities, input_label, output_label
       FROM public.tool_translations
       WHERE tool_id = ANY($1::uuid[])`,
      [ids],
    );

    const trMap = new Map<string, AdminToolRecord['translations']>();
    for (const row of trRes.rows) {
      const current = trMap.get(row.tool_id) ?? {
        vi: emptyAdminToolTr(),
        en: emptyAdminToolTr(),
      };
      current[row.locale] = {
        title: row.title,
        shortDescription: row.short_description,
        overview: row.overview,
        metaTitle: row.meta_title ?? '',
        metaDescription: row.meta_description ?? '',
        keywords: Array.isArray(row.keywords) ? row.keywords : [],
        capabilities: Array.isArray(row.capabilities) ? row.capabilities : [],
        inputLabel: row.input_label ?? '',
        outputLabel: row.output_label ?? '',
      };
      trMap.set(row.tool_id, current);
    }

    return res.rows.map((r) => ({
      id: r.id,
      categoryId: r.category_id,
      categorySlug: r.category_slug,
      slug: r.slug,
      iconName: r.icon_name,
      tier: r.tier,
      status: r.status,
      isFeatured: r.is_featured,
      isPopular: r.is_popular,
      isNew: r.is_new,
      freeDailyLimit: r.free_daily_limit,
      proDailyLimit: r.pro_daily_limit,
      usageCount: Number(r.usage_count ?? 0),
      usageLabelVi: r.usage_label_vi,
      usageLabelEn: r.usage_label_en,
      sortOrder: r.sort_order,
      translations: trMap.get(r.id) ?? { vi: emptyAdminToolTr(), en: emptyAdminToolTr() },
    }));
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to load admin tools.');
  }
}

export async function createAdminTool(input: AdminToolCreateInput): Promise<AdminToolRecord> {
  try {
    const id = await withTransaction(async (tx) => {
      const res = await tx.query<{ id: string }>(
        `INSERT INTO public.tools (
           category_id, slug, icon_name, tier, status, is_featured, is_popular, is_new,
           free_daily_limit, pro_daily_limit, usage_label_vi, usage_label_en, sort_order, published_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())
         RETURNING id`,
        [
          input.categoryId,
          input.slug,
          input.iconName,
          input.tier,
          input.status,
          input.isFeatured,
          input.isPopular,
          input.isNew,
          input.freeDailyLimit ?? null,
          input.proDailyLimit ?? null,
          input.usageLabelVi ?? null,
          input.usageLabelEn ?? null,
          input.sortOrder,
        ],
      );
      const toolId = res.rows[0].id;
      for (const tr of input.translations) {
        await tx.query(
          `INSERT INTO public.tool_translations (
             tool_id, locale, title, short_description, overview, meta_title, meta_description,
             keywords, capabilities, input_label, output_label
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb, $10, $11)`,
          [
            toolId,
            tr.locale,
            tr.title,
            tr.shortDescription,
            tr.overview,
            tr.metaTitle ?? null,
            tr.metaDescription ?? null,
            JSON.stringify(tr.keywords),
            JSON.stringify(tr.capabilities),
            tr.inputLabel ?? null,
            tr.outputLabel ?? null,
          ],
        );
      }
      return toolId;
    });

    const all = await listAllAdminTools();
    const found = all.find((t) => t.id === id);
    if (!found) throw new Error('Created tool could not be reloaded.');
    return found;
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to create tool.');
  }
}

export async function updateAdminTool(
  id: string,
  patch: AdminToolPatchInput,
): Promise<AdminToolRecord | null> {
  try {
    const exists = await withTransaction(async (tx) => {
      const hasFreeLimit = Object.prototype.hasOwnProperty.call(patch, 'freeDailyLimit');
      const hasProLimit = Object.prototype.hasOwnProperty.call(patch, 'proDailyLimit');
      const hasLabelVi = Object.prototype.hasOwnProperty.call(patch, 'usageLabelVi');
      const hasLabelEn = Object.prototype.hasOwnProperty.call(patch, 'usageLabelEn');

      const res = await tx.query<{ id: string }>(
        `UPDATE public.tools
         SET category_id = COALESCE($2, category_id),
             slug = COALESCE($3, slug),
             icon_name = COALESCE($4, icon_name),
             tier = COALESCE($5, tier),
             status = COALESCE($6, status),
             is_featured = COALESCE($7, is_featured),
             is_popular = COALESCE($8, is_popular),
             is_new = COALESCE($9, is_new),
             free_daily_limit = CASE WHEN $10::boolean THEN $11 ELSE free_daily_limit END,
             pro_daily_limit = CASE WHEN $12::boolean THEN $13 ELSE pro_daily_limit END,
             usage_label_vi = CASE WHEN $14::boolean THEN $15 ELSE usage_label_vi END,
             usage_label_en = CASE WHEN $16::boolean THEN $17 ELSE usage_label_en END,
             sort_order = COALESCE($18, sort_order)
         WHERE id = $1 AND deleted_at IS NULL
         RETURNING id`,
        [
          id,
          patch.categoryId ?? null,
          patch.slug ?? null,
          patch.iconName ?? null,
          patch.tier ?? null,
          patch.status ?? null,
          patch.isFeatured ?? null,
          patch.isPopular ?? null,
          patch.isNew ?? null,
          hasFreeLimit,
          patch.freeDailyLimit ?? null,
          hasProLimit,
          patch.proDailyLimit ?? null,
          hasLabelVi,
          patch.usageLabelVi ?? null,
          hasLabelEn,
          patch.usageLabelEn ?? null,
          patch.sortOrder ?? null,
        ],
      );
      if ((res.rowCount ?? 0) === 0) return false;

      if (patch.translations && patch.translations.length > 0) {
        for (const tr of patch.translations) {
          await tx.query(
            `INSERT INTO public.tool_translations (
               tool_id, locale, title, short_description, overview, meta_title, meta_description,
               keywords, capabilities, input_label, output_label
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb, $10, $11)
             ON CONFLICT (tool_id, locale) DO UPDATE SET
               title = EXCLUDED.title,
               short_description = EXCLUDED.short_description,
               overview = EXCLUDED.overview,
               meta_title = EXCLUDED.meta_title,
               meta_description = EXCLUDED.meta_description,
               keywords = EXCLUDED.keywords,
               capabilities = EXCLUDED.capabilities,
               input_label = EXCLUDED.input_label,
               output_label = EXCLUDED.output_label`,
            [
              id,
              tr.locale,
              tr.title,
              tr.shortDescription,
              tr.overview,
              tr.metaTitle ?? null,
              tr.metaDescription ?? null,
              JSON.stringify(tr.keywords),
              JSON.stringify(tr.capabilities),
              tr.inputLabel ?? null,
              tr.outputLabel ?? null,
            ],
          );
        }
      }
      return true;
    });

    if (!exists) return null;
    const all = await listAllAdminTools();
    return all.find((t) => t.id === id) ?? null;
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to update tool.');
  }
}

export async function deleteAdminTool(id: string): Promise<boolean> {
  try {
    const res = await dbQuery<{ id: string }>(
      `UPDATE public.tools
       SET deleted_at = NOW(), status = 'archived'
       WHERE id = $1 AND deleted_at IS NULL
       RETURNING id`,
      [id],
    );
    return (res.rowCount ?? 0) > 0;
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to delete tool.');
  }
}

function mapBlogRow(r: {
  id: string;
  slug: string;
  locale: Locale;
  category_id: string | null;
  category_slug: string | null;
  author_id: string | null;
  author_email: string | null;
  title: string;
  excerpt: string;
  content_markdown: string;
  cover_image_url: string | null;
  reading_time_minutes: number;
  status: 'draft' | 'scheduled' | 'published' | 'archived';
  published_at: Date | string | null;
  scheduled_at: Date | string | null;
  meta_title: string | null;
  meta_description: string | null;
  canonical_url: string | null;
  og_image_url: string | null;
  is_indexable: boolean;
  created_at: Date | string;
  updated_at: Date | string;
}): AdminBlogPostRecord {
  return {
    id: r.id,
    slug: r.slug,
    locale: r.locale,
    categoryId: r.category_id,
    categorySlug: r.category_slug,
    authorId: r.author_id,
    authorEmail: r.author_email,
    title: r.title,
    excerpt: r.excerpt,
    contentMarkdown: r.content_markdown,
    coverImageUrl: r.cover_image_url,
    readingTimeMinutes: Number(r.reading_time_minutes ?? 4),
    status: r.status,
    publishedAt: iso(r.published_at),
    scheduledAt: iso(r.scheduled_at),
    metaTitle: r.meta_title,
    metaDescription: r.meta_description,
    canonicalUrl: r.canonical_url,
    ogImageUrl: r.og_image_url,
    isIndexable: Boolean(r.is_indexable),
    createdAt: iso(r.created_at) ?? '',
    updatedAt: iso(r.updated_at) ?? '',
  };
}

export async function listAdminBlogPosts(
  query: AdminBlogQueryInput,
): Promise<{ posts: AdminBlogPostRecord[]; pagination: PaginationMeta }> {
  try {
    const conditions: string[] = ['b.deleted_at IS NULL'];
    const values: unknown[] = [];

    if (query.q && query.q.trim()) {
      values.push(`%${query.q.trim()}%`);
      const idx = values.length;
      conditions.push(`(b.title ILIKE $${idx} OR b.slug ILIKE $${idx} OR b.excerpt ILIKE $${idx})`);
    }
    if (query.locale) {
      values.push(query.locale);
      conditions.push(`b.locale = $${values.length}`);
    }
    if (query.status) {
      values.push(query.status);
      conditions.push(`b.status = $${values.length}`);
    }

    const where = conditions.join(' AND ');
    const countRes = await dbQuery<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM public.blog_posts b WHERE ${where}`,
      values,
    );
    const total = Number(countRes.rows[0]?.total ?? 0);
    const offset = (query.page - 1) * query.limit;
    const listValues = [...values, query.limit, offset];

    const res = await dbQuery<Parameters<typeof mapBlogRow>[0]>(
      `SELECT b.id, b.slug, b.locale, b.category_id, c.slug AS category_slug,
              b.author_id, p.email AS author_email, b.title, b.excerpt, b.content_markdown,
              b.cover_image_url, b.reading_time_minutes, b.status,
              b.published_at, b.scheduled_at, b.meta_title, b.meta_description,
              b.canonical_url, b.og_image_url, b.is_indexable, b.created_at, b.updated_at
       FROM public.blog_posts b
       LEFT JOIN public.categories c ON c.id = b.category_id
       LEFT JOIN public.profiles p ON p.id = b.author_id
       WHERE ${where}
       ORDER BY b.updated_at DESC
       LIMIT $${listValues.length - 1} OFFSET $${listValues.length}`,
      listValues,
    );

    return {
      posts: res.rows.map(mapBlogRow),
      pagination: paginationOf(total, query.page, query.limit),
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to load blog posts.');
  }
}

export async function createAdminBlogPost(
  authorId: string,
  input: AdminBlogPostCreateInput,
): Promise<AdminBlogPostRecord> {
  try {
    const publishedAt = input.status === 'published' ? new Date().toISOString() : null;
    const res = await dbQuery<{ id: string }>(
      `INSERT INTO public.blog_posts (
         author_id, category_id, slug, locale, title, excerpt, content_markdown,
         cover_image_url, reading_time_minutes, status, published_at, scheduled_at,
         meta_title, meta_description, canonical_url, og_image_url, is_indexable
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
       RETURNING id`,
      [
        authorId,
        input.categoryId ?? null,
        input.slug,
        input.locale,
        input.title,
        input.excerpt,
        input.contentMarkdown,
        input.coverImageUrl || null,
        input.readingTimeMinutes,
        input.status,
        publishedAt,
        input.status === 'scheduled' ? input.scheduledAt ?? null : null,
        input.metaTitle || null,
        input.metaDescription || null,
        input.canonicalUrl || null,
        input.ogImageUrl || null,
        input.isIndexable,
      ],
    );

    const list = await dbQuery<Parameters<typeof mapBlogRow>[0]>(
      `SELECT b.id, b.slug, b.locale, b.category_id, c.slug AS category_slug,
              b.author_id, p.email AS author_email, b.title, b.excerpt, b.content_markdown,
              b.cover_image_url, b.reading_time_minutes, b.status,
              b.published_at, b.scheduled_at, b.meta_title, b.meta_description,
              b.canonical_url, b.og_image_url, b.is_indexable, b.created_at, b.updated_at
       FROM public.blog_posts b
       LEFT JOIN public.categories c ON c.id = b.category_id
       LEFT JOIN public.profiles p ON p.id = b.author_id
       WHERE b.id = $1`,
      [res.rows[0].id],
    );
    return mapBlogRow(list.rows[0]);
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to create blog post.');
  }
}

export async function updateAdminBlogPost(
  id: string,
  patch: AdminBlogPostPatchInput,
): Promise<AdminBlogPostRecord | null> {
  try {
    const existingRes = await dbQuery<{
      status: 'draft' | 'scheduled' | 'published' | 'archived';
      published_at: Date | string | null;
      scheduled_at: Date | string | null;
    }>(
      'SELECT status, published_at, scheduled_at FROM public.blog_posts WHERE id = $1 AND deleted_at IS NULL LIMIT 1',
      [id],
    );
    const existing = existingRes.rows[0];
    if (!existing) return null;

    const nextStatus = patch.status ?? existing.status;
    const nextScheduledAt =
      nextStatus === 'scheduled'
        ? (patch.scheduledAt !== undefined ? patch.scheduledAt : iso(existing.scheduled_at))
        : null;
    if (nextStatus === 'scheduled' && !nextScheduledAt) {
      throw new AppError(
        400,
        'SCHEDULED_DATE_REQUIRED',
        'Scheduled posts require a scheduled publish timestamp.',
      );
    }
    const nextPublishedAt =
      nextStatus === 'published' ? (iso(existing.published_at) ?? new Date().toISOString()) : iso(existing.published_at);

    await dbQuery(
      `UPDATE public.blog_posts
       SET slug = COALESCE($2, slug),
           locale = COALESCE($3, locale),
           category_id = CASE WHEN $4::boolean THEN $5 ELSE category_id END,
           title = COALESCE($6, title),
           excerpt = COALESCE($7, excerpt),
           content_markdown = COALESCE($8, content_markdown),
           cover_image_url = CASE WHEN $9::boolean THEN $10 ELSE cover_image_url END,
           reading_time_minutes = COALESCE($11, reading_time_minutes),
           status = $12,
           published_at = $13,
           scheduled_at = $14,
           meta_title = CASE WHEN $15::boolean THEN $16 ELSE meta_title END,
           meta_description = CASE WHEN $17::boolean THEN $18 ELSE meta_description END,
           canonical_url = CASE WHEN $19::boolean THEN $20 ELSE canonical_url END,
           og_image_url = CASE WHEN $21::boolean THEN $22 ELSE og_image_url END,
           is_indexable = COALESCE($23, is_indexable)
       WHERE id = $1 AND deleted_at IS NULL`,
      [
        id,
        patch.slug ?? null,
        patch.locale ?? null,
        Object.prototype.hasOwnProperty.call(patch, 'categoryId'),
        patch.categoryId ?? null,
        patch.title ?? null,
        patch.excerpt ?? null,
        patch.contentMarkdown ?? null,
        Object.prototype.hasOwnProperty.call(patch, 'coverImageUrl'),
        patch.coverImageUrl || null,
        patch.readingTimeMinutes ?? null,
        nextStatus,
        nextPublishedAt,
        nextScheduledAt,
        Object.prototype.hasOwnProperty.call(patch, 'metaTitle'),
        patch.metaTitle || null,
        Object.prototype.hasOwnProperty.call(patch, 'metaDescription'),
        patch.metaDescription || null,
        Object.prototype.hasOwnProperty.call(patch, 'canonicalUrl'),
        patch.canonicalUrl || null,
        Object.prototype.hasOwnProperty.call(patch, 'ogImageUrl'),
        patch.ogImageUrl || null,
        patch.isIndexable ?? null,
      ],
    );

    const list = await dbQuery<Parameters<typeof mapBlogRow>[0]>(
      `SELECT b.id, b.slug, b.locale, b.category_id, c.slug AS category_slug,
              b.author_id, p.email AS author_email, b.title, b.excerpt, b.content_markdown,
              b.cover_image_url, b.reading_time_minutes, b.status,
              b.published_at, b.scheduled_at, b.meta_title, b.meta_description,
              b.canonical_url, b.og_image_url, b.is_indexable, b.created_at, b.updated_at
       FROM public.blog_posts b
       LEFT JOIN public.categories c ON c.id = b.category_id
       LEFT JOIN public.profiles p ON p.id = b.author_id
       WHERE b.id = $1`,
      [id],
    );
    return mapBlogRow(list.rows[0]);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw mapDatabaseError(error, 'Failed to update blog post.');
  }
}

export async function deleteAdminBlogPost(id: string): Promise<boolean> {
  try {
    const res = await dbQuery<{ id: string }>(
      "UPDATE public.blog_posts SET deleted_at = NOW(), status = 'archived' WHERE id = $1 AND deleted_at IS NULL RETURNING id",
      [id],
    );
    return (res.rowCount ?? 0) > 0;
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to delete blog post.');
  }
}

async function upsertSetting(
  key: string,
  group: string,
  value: unknown,
  isPublic: boolean,
  updatedBy: string,
): Promise<void> {
  await dbQuery(
    `INSERT INTO public.system_settings (setting_key, setting_group, setting_value, is_public, updated_by)
     VALUES ($1, $2, $3::jsonb, $4, $5)
     ON CONFLICT (setting_key) DO UPDATE SET
       setting_group = EXCLUDED.setting_group,
       setting_value = EXCLUDED.setting_value,
       is_public = EXCLUDED.is_public,
       updated_by = EXCLUDED.updated_by`,
    [key, group, JSON.stringify(value), isPublic, updatedBy],
  );
}

export async function getAdminSeoSettings(): Promise<AdminSeoSettingsInput> {
  try {
    const res = await dbQuery<{ setting_key: string; setting_value: unknown }>(
      "SELECT setting_key, setting_value FROM public.system_settings WHERE setting_group = 'seo'",
    );
    const map = new Map(res.rows.map((r) => [r.setting_key, r.setting_value]));
    return {
      metaTitleVi: String(map.get('seo.meta_title_vi') ?? 'ToolNova – Nền tảng công cụ trực tuyến song ngữ'),
      metaTitleEn: String(map.get('seo.meta_title_en') ?? 'ToolNova – Bilingual Online Tools Platform'),
      metaDescriptionVi: String(
        map.get('seo.meta_description_vi') ?? 'Nền tảng công cụ trực tuyến song ngữ Việt – Anh gọn nhẹ, hiện đại.',
      ),
      metaDescriptionEn: String(
        map.get('seo.meta_description_en') ?? 'Clean bilingual Vietnamese and English online utility platform.',
      ),
      canonicalBaseUrl: String(map.get('seo.canonical_base_url') ?? ''),
      ogDefaultImageUrl: String(map.get('seo.og_default_image_url') ?? ''),
      sitemapEnabled: Boolean(map.get('seo.sitemap_enabled') ?? true),
      robotsAllowIndex: Boolean(map.get('seo.robots_allow_index') ?? true),
      robotsCustomNote: String(map.get('seo.robots_custom_note') ?? ''),
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to load SEO settings.');
  }
}

export async function saveAdminSeoSettings(
  actorId: string,
  input: AdminSeoSettingsInput,
): Promise<AdminSeoSettingsInput> {
  try {
    await Promise.all([
      upsertSetting('seo.meta_title_vi', 'seo', input.metaTitleVi, true, actorId),
      upsertSetting('seo.meta_title_en', 'seo', input.metaTitleEn, true, actorId),
      upsertSetting('seo.meta_description_vi', 'seo', input.metaDescriptionVi, true, actorId),
      upsertSetting('seo.meta_description_en', 'seo', input.metaDescriptionEn, true, actorId),
      upsertSetting('seo.canonical_base_url', 'seo', input.canonicalBaseUrl, true, actorId),
      upsertSetting('seo.og_default_image_url', 'seo', input.ogDefaultImageUrl ?? '', true, actorId),
      upsertSetting('seo.sitemap_enabled', 'seo', input.sitemapEnabled, false, actorId),
      upsertSetting('seo.robots_allow_index', 'seo', input.robotsAllowIndex, false, actorId),
      upsertSetting('seo.robots_custom_note', 'seo', input.robotsCustomNote ?? '', false, actorId),
    ]);
    return getAdminSeoSettings();
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to save SEO settings.');
  }
}

export async function getAdminSystemSettingsStructured(): Promise<AdminSystemSettingsInput> {
  try {
    const res = await dbQuery<{ setting_key: string; setting_value: unknown }>(
      "SELECT setting_key, setting_value FROM public.system_settings WHERE setting_group IN ('site', 'limits', 'ui')",
    );
    const map = new Map(res.rows.map((r) => [r.setting_key, r.setting_value]));
    return {
      brandName: String(map.get('site.brand_name') ?? 'ToolNova'),
      taglineVi: String(map.get('site.tagline_vi') ?? 'Công cụ trực tuyến gọn nhẹ cho mỗi ngày'),
      taglineEn: String(map.get('site.tagline_en') ?? 'Clean web tools for everyday work'),
      logoUrl: String(map.get('site.logo_url') ?? ''),
      supportEmail: String(map.get('site.support_email') ?? 'support@toolnova.example'),
      defaultLocale: map.get('ui.default_locale') === 'en' ? 'en' : 'vi',
      defaultTheme:
        map.get('ui.default_theme') === 'light' || map.get('ui.default_theme') === 'dark'
          ? (map.get('ui.default_theme') as 'light' | 'dark')
          : 'system',
      freeDailyQuota: Number(map.get('limits.free_daily_quota') ?? 20),
      proDailyQuota: Number(map.get('limits.pro_daily_quota') ?? 500),
      maintenanceMode: Boolean(map.get('site.maintenance_mode') ?? false),
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to load system settings.');
  }
}

export async function saveAdminSystemSettings(
  actorId: string,
  input: AdminSystemSettingsInput,
): Promise<AdminSystemSettingsInput> {
  try {
    await Promise.all([
      upsertSetting('site.brand_name', 'site', input.brandName, true, actorId),
      upsertSetting('site.tagline_vi', 'site', input.taglineVi, true, actorId),
      upsertSetting('site.tagline_en', 'site', input.taglineEn, true, actorId),
      upsertSetting('site.logo_url', 'site', input.logoUrl ?? '', true, actorId),
      upsertSetting('site.support_email', 'site', input.supportEmail, true, actorId),
      upsertSetting('site.maintenance_mode', 'site', input.maintenanceMode, true, actorId),
      upsertSetting('ui.default_locale', 'ui', input.defaultLocale, true, actorId),
      upsertSetting('ui.default_theme', 'ui', input.defaultTheme, true, actorId),
      upsertSetting('limits.free_daily_quota', 'limits', input.freeDailyQuota, false, actorId),
      upsertSetting('limits.pro_daily_quota', 'limits', input.proDailyQuota, false, actorId),
    ]);
    return getAdminSystemSettingsStructured();
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to save system settings.');
  }
}

export async function listAdminAuditLogs(
  query: AdminAuditQueryInput,
): Promise<{ logs: AdminAuditLogRow[]; pagination: PaginationMeta }> {
  try {
    const conditions: string[] = ['1 = 1'];
    const values: unknown[] = [];

    if (query.action && query.action.trim()) {
      values.push(`%${query.action.trim()}%`);
      conditions.push(`a.action ILIKE $${values.length}`);
    }
    if (query.entityType && query.entityType.trim()) {
      values.push(query.entityType.trim());
      conditions.push(`a.entity_type = $${values.length}`);
    }
    if (query.status) {
      values.push(query.status);
      conditions.push(`a.status = $${values.length}`);
    }
    if (query.q && query.q.trim()) {
      values.push(`%${query.q.trim()}%`);
      const idx = values.length;
      conditions.push(`(a.action ILIKE $${idx} OR COALESCE(p.email, '') ILIKE $${idx} OR a.entity_type ILIKE $${idx})`);
    }

    const where = conditions.join(' AND ');
    const countRes = await dbQuery<{ total: number }>(
      `SELECT COUNT(*)::int AS total
       FROM public.audit_logs a
       LEFT JOIN public.profiles p ON p.id = a.actor_id
       WHERE ${where}`,
      values,
    );
    const total = Number(countRes.rows[0]?.total ?? 0);
    const offset = (query.page - 1) * query.limit;
    const listValues = [...values, query.limit, offset];

    const res = await dbQuery<{
      id: string;
      actor_id: string | null;
      actor_email: string | null;
      actor_role: string | null;
      action: string;
      entity_type: string;
      entity_id: string | null;
      request_id: string | null;
      ip_address: string | null;
      status: string;
      changes_json: Record<string, unknown> | null;
      created_at: Date | string;
    }>(
      `SELECT a.id, a.actor_id, p.email AS actor_email, r.code AS actor_role,
              a.action, a.entity_type, a.entity_id, a.request_id, a.ip_address,
              a.status, a.changes_json, a.created_at
       FROM public.audit_logs a
       LEFT JOIN public.profiles p ON p.id = a.actor_id
       LEFT JOIN public.roles r ON r.id = p.role_id
       WHERE ${where}
       ORDER BY a.created_at DESC
       LIMIT $${listValues.length - 1} OFFSET $${listValues.length}`,
      listValues,
    );

    return {
      logs: res.rows.map((r) => ({
        id: r.id,
        actorId: r.actor_id,
        actorEmail: r.actor_email,
        actorRole: r.actor_role,
        action: r.action,
        entityType: r.entity_type,
        entityId: r.entity_id,
        requestId: r.request_id,
        ipAddress: r.ip_address,
        status: r.status,
        changes: sanitizeAuditRecord(r.changes_json ?? {}),
        createdAt: iso(r.created_at) ?? '',
      })),
      pagination: paginationOf(total, query.page, query.limit),
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to load audit logs.');
  }
}
