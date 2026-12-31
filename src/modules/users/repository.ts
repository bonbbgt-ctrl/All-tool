import { dbQuery } from '../../../database/client';
import { mapDatabaseError } from '../shared/errors';

export interface RoleRecord {
  id: string;
  code: string;
  name: string;
  description: string | null;
  permissions: string[];
  isSystem: boolean;
}

export interface ProfileRecord {
  id: string;
  authUserId: string | null;
  roleId: string;
  roleCode: string;
  email: string;
  fullName: string;
  preferredLocale: 'vi' | 'en';
  preferredTheme: 'light' | 'dark' | 'system';
  planTier: 'free' | 'pro' | 'team';
  status: 'active' | 'invited' | 'suspended';
  createdAt: string;
  updatedAt: string;
}

export async function listRoles(): Promise<RoleRecord[]> {
  try {
    const res = await dbQuery<{
      id: string;
      code: string;
      name: string;
      description: string | null;
      permissions: string[];
      is_system: boolean;
    }>(
      `SELECT id, code, name, description, permissions, is_system
       FROM public.roles
       WHERE deleted_at IS NULL
       ORDER BY code ASC`,
    );
    return res.rows.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      description: r.description,
      permissions: Array.isArray(r.permissions) ? r.permissions : [],
      isSystem: r.is_system,
    }));
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to list roles.');
  }
}

export async function findRoleByCode(code: string): Promise<RoleRecord | null> {
  try {
    const res = await dbQuery<{
      id: string;
      code: string;
      name: string;
      description: string | null;
      permissions: string[];
      is_system: boolean;
    }>(
      `SELECT id, code, name, description, permissions, is_system
       FROM public.roles
       WHERE code = $1 AND deleted_at IS NULL
       LIMIT 1`,
      [code],
    );
    const r = res.rows[0];
    if (!r) return null;
    return {
      id: r.id,
      code: r.code,
      name: r.name,
      description: r.description,
      permissions: Array.isArray(r.permissions) ? r.permissions : [],
      isSystem: r.is_system,
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to fetch role.');
  }
}

export async function createProfile(input: {
  roleId: string;
  email: string;
  fullName: string;
  preferredLocale?: 'vi' | 'en';
}): Promise<ProfileRecord> {
  try {
    const res = await dbQuery<{
      id: string;
      auth_user_id: string | null;
      role_id: string;
      role_code: string;
      email: string;
      full_name: string;
      preferred_locale: 'vi' | 'en';
      preferred_theme: 'light' | 'dark' | 'system';
      plan_tier: 'free' | 'pro' | 'team';
      status: 'active' | 'invited' | 'suspended';
      created_at: Date | string;
      updated_at: Date | string;
    }>(
      `WITH inserted AS (
         INSERT INTO public.profiles (role_id, email, full_name, preferred_locale)
         VALUES ($1, $2, $3, $4)
         RETURNING *
       )
       SELECT i.id, i.auth_user_id, i.role_id, r.code AS role_code, i.email, i.full_name,
              i.preferred_locale, i.preferred_theme, i.plan_tier, i.status, i.created_at, i.updated_at
       FROM inserted i
       INNER JOIN public.roles r ON r.id = i.role_id`,
      [input.roleId, input.email.toLowerCase(), input.fullName, input.preferredLocale ?? 'vi'],
    );
    const row = res.rows[0];
    return {
      id: row.id,
      authUserId: row.auth_user_id,
      roleId: row.role_id,
      roleCode: row.role_code,
      email: row.email,
      fullName: row.full_name,
      preferredLocale: row.preferred_locale,
      preferredTheme: row.preferred_theme,
      planTier: row.plan_tier,
      status: row.status,
      createdAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString(),
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to create profile.');
  }
}

export async function softDeleteProfileById(id: string): Promise<boolean> {
  try {
    const res = await dbQuery<{ id: string }>(
      `UPDATE public.profiles
       SET deleted_at = NOW(), status = 'suspended'
       WHERE id = $1 AND deleted_at IS NULL
       RETURNING id`,
      [id],
    );
    return (res.rowCount ?? 0) > 0;
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to delete profile.');
  }
}
