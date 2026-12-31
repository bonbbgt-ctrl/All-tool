import { dbQuery, withTransaction } from '../../../database/client';
import type { AdminUserSummary, AuthUser, Locale, RoleCode, ThemeMode } from '../../types';
import { mapDatabaseError } from '../shared/errors';

export interface AuthAccountRow {
  id: string;
  email: string;
  fullName: string;
  roleId: string;
  roleCode: RoleCode;
  planTier: 'free' | 'pro' | 'team';
  avatarUrl: string | null;
  preferredLocale: Locale;
  preferredTheme: ThemeMode;
  status: 'active' | 'invited' | 'suspended';
  emailVerifiedAt: string | null;
  passwordChangedAt: string | null;
  lastLoginAt: string | null;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SessionLookupRow {
  sessionId: string;
  familyId: string;
  profileId: string;
  email: string;
  roleCode: RoleCode;
  status: 'active' | 'invited' | 'suspended';
  emailVerifiedAt: string | null;
  expiresAt: string;
  refreshExpiresAt: string;
  revokedAt: string | null;
}

export interface RefreshLookupRow extends SessionLookupRow {
  replacedById: string | null;
}

export interface TokenLookupRow {
  id: string;
  profileId: string;
  tokenType: 'email_verification' | 'password_reset';
  expiresAt: string;
  usedAt: string | null;
  email: string;
  fullName: string;
  preferredLocale: Locale;
}

function toIso(val: Date | string | null | undefined): string | null {
  if (!val) return null;
  return new Date(val).toISOString();
}

export function mapAccountToAuthUser(
  account: AuthAccountRow,
  subscription?: AuthUser['subscription'],
): AuthUser {
  return {
    id: account.id,
    email: account.email,
    fullName: account.fullName,
    role: account.roleCode,
    planTier: account.planTier,
    avatarUrl: account.avatarUrl,
    preferredLocale: account.preferredLocale,
    preferredTheme: account.preferredTheme,
    status: account.status,
    emailVerified: Boolean(account.emailVerifiedAt),
    emailVerifiedAt: account.emailVerifiedAt,
    lastLoginAt: account.lastLoginAt,
    passwordChangedAt: account.passwordChangedAt,
    createdAt: account.createdAt,
    subscription: subscription ?? null,
  };
}

export async function createUserAccount(input: {
  email: string;
  fullName: string;
  passwordHash: string;
  preferredLocale: Locale;
}): Promise<AuthAccountRow> {
  try {
    return await withTransaction(async (tx) => {
      const roleRes = await tx.query<{ id: string; code: RoleCode }>(
        `SELECT id, code FROM public.roles WHERE code = 'user' AND deleted_at IS NULL LIMIT 1`,
      );
      const userRole = roleRes.rows[0];
      if (!userRole) {
        throw new Error('Default user role is not seeded in public.roles.');
      }

      const profileRes = await tx.query<{
        id: string;
        email: string;
        full_name: string;
        role_id: string;
        plan_tier: 'free' | 'pro' | 'team';
        avatar_url: string | null;
        preferred_locale: Locale;
        preferred_theme: ThemeMode;
        status: 'active' | 'invited' | 'suspended';
        email_verified_at: Date | string | null;
        password_changed_at: Date | string | null;
        last_login_at: Date | string | null;
        failed_login_attempts: number;
        locked_until: Date | string | null;
        created_at: Date | string;
        updated_at: Date | string;
      }>(
        `INSERT INTO public.profiles (role_id, email, full_name, preferred_locale, plan_tier, status, password_changed_at)
         VALUES ($1, $2, $3, $4, 'free', 'active', NOW())
         RETURNING id, email, full_name, role_id, plan_tier, avatar_url, preferred_locale,
                   preferred_theme, status, email_verified_at, password_changed_at, last_login_at,
                   failed_login_attempts, locked_until, created_at, updated_at`,
        [userRole.id, input.email.toLowerCase(), input.fullName, input.preferredLocale],
      );
      const p = profileRes.rows[0];

      await tx.query(
        `INSERT INTO public.auth_credentials (profile_id, password_hash, algorithm)
         VALUES ($1, $2, 'argon2id')`,
        [p.id, input.passwordHash],
      );

      // Attach initial Free subscription record when the free plan exists
      await tx.query(
        `INSERT INTO public.subscriptions (profile_id, plan_id, status, provider)
         SELECT $1, id, 'active', 'manual'
         FROM public.plans
         WHERE code = 'free' AND deleted_at IS NULL
         LIMIT 1`,
        [p.id],
      );

      return {
        id: p.id,
        email: p.email,
        fullName: p.full_name,
        roleId: p.role_id,
        roleCode: userRole.code,
        planTier: p.plan_tier,
        avatarUrl: p.avatar_url,
        preferredLocale: p.preferred_locale,
        preferredTheme: p.preferred_theme,
        status: p.status,
        emailVerifiedAt: toIso(p.email_verified_at),
        passwordChangedAt: toIso(p.password_changed_at),
        lastLoginAt: toIso(p.last_login_at),
        failedLoginAttempts: p.failed_login_attempts,
        lockedUntil: toIso(p.locked_until),
        createdAt: new Date(p.created_at).toISOString(),
        updatedAt: new Date(p.updated_at).toISOString(),
      };
    });
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to create user account.');
  }
}

export async function findAuthCredentialsByEmail(email: string): Promise<{
  account: AuthAccountRow;
  passwordHash: string;
} | null> {
  try {
    const res = await dbQuery<{
      id: string;
      email: string;
      full_name: string;
      role_id: string;
      role_code: RoleCode;
      plan_tier: 'free' | 'pro' | 'team';
      avatar_url: string | null;
      preferred_locale: Locale;
      preferred_theme: ThemeMode;
      status: 'active' | 'invited' | 'suspended';
      email_verified_at: Date | string | null;
      password_changed_at: Date | string | null;
      last_login_at: Date | string | null;
      failed_login_attempts: number;
      locked_until: Date | string | null;
      created_at: Date | string;
      updated_at: Date | string;
      password_hash: string;
    }>(
      `SELECT p.id, p.email, p.full_name, p.role_id, r.code AS role_code, p.plan_tier,
              p.avatar_url, p.preferred_locale, p.preferred_theme, p.status,
              p.email_verified_at, p.password_changed_at, p.last_login_at,
              p.failed_login_attempts, p.locked_until, p.created_at, p.updated_at,
              c.password_hash
       FROM public.profiles p
       INNER JOIN public.roles r ON r.id = p.role_id
       INNER JOIN public.auth_credentials c ON c.profile_id = p.id
       WHERE lower(p.email) = lower($1) AND p.deleted_at IS NULL
       LIMIT 1`,
      [email],
    );
    const row = res.rows[0];
    if (!row) return null;

    return {
      account: {
        id: row.id,
        email: row.email,
        fullName: row.full_name,
        roleId: row.role_id,
        roleCode: row.role_code,
        planTier: row.plan_tier,
        avatarUrl: row.avatar_url,
        preferredLocale: row.preferred_locale,
        preferredTheme: row.preferred_theme,
        status: row.status,
        emailVerifiedAt: toIso(row.email_verified_at),
        passwordChangedAt: toIso(row.password_changed_at),
        lastLoginAt: toIso(row.last_login_at),
        failedLoginAttempts: row.failed_login_attempts,
        lockedUntil: toIso(row.locked_until),
        createdAt: new Date(row.created_at).toISOString(),
        updatedAt: new Date(row.updated_at).toISOString(),
      },
      passwordHash: row.password_hash,
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to query account credentials.');
  }
}

export async function findAuthCredentialsById(profileId: string): Promise<{
  account: AuthAccountRow;
  passwordHash: string;
} | null> {
  try {
    const res = await dbQuery<{
      id: string;
      email: string;
      full_name: string;
      role_id: string;
      role_code: RoleCode;
      plan_tier: 'free' | 'pro' | 'team';
      avatar_url: string | null;
      preferred_locale: Locale;
      preferred_theme: ThemeMode;
      status: 'active' | 'invited' | 'suspended';
      email_verified_at: Date | string | null;
      password_changed_at: Date | string | null;
      last_login_at: Date | string | null;
      failed_login_attempts: number;
      locked_until: Date | string | null;
      created_at: Date | string;
      updated_at: Date | string;
      password_hash: string;
    }>(
      `SELECT p.id, p.email, p.full_name, p.role_id, r.code AS role_code, p.plan_tier,
              p.avatar_url, p.preferred_locale, p.preferred_theme, p.status,
              p.email_verified_at, p.password_changed_at, p.last_login_at,
              p.failed_login_attempts, p.locked_until, p.created_at, p.updated_at,
              c.password_hash
       FROM public.profiles p
       INNER JOIN public.roles r ON r.id = p.role_id
       INNER JOIN public.auth_credentials c ON c.profile_id = p.id
       WHERE p.id = $1 AND p.deleted_at IS NULL
       LIMIT 1`,
      [profileId],
    );
    const row = res.rows[0];
    if (!row) return null;

    return {
      account: {
        id: row.id,
        email: row.email,
        fullName: row.full_name,
        roleId: row.role_id,
        roleCode: row.role_code,
        planTier: row.plan_tier,
        avatarUrl: row.avatar_url,
        preferredLocale: row.preferred_locale,
        preferredTheme: row.preferred_theme,
        status: row.status,
        emailVerifiedAt: toIso(row.email_verified_at),
        passwordChangedAt: toIso(row.password_changed_at),
        lastLoginAt: toIso(row.last_login_at),
        failedLoginAttempts: row.failed_login_attempts,
        lockedUntil: toIso(row.locked_until),
        createdAt: new Date(row.created_at).toISOString(),
        updatedAt: new Date(row.updated_at).toISOString(),
      },
      passwordHash: row.password_hash,
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to query account credentials.');
  }
}

export async function findProfileByIdWithSubscription(profileId: string): Promise<AuthUser | null> {
  try {
    const res = await dbQuery<{
      id: string;
      email: string;
      full_name: string;
      role_id: string;
      role_code: RoleCode;
      plan_tier: 'free' | 'pro' | 'team';
      avatar_url: string | null;
      preferred_locale: Locale;
      preferred_theme: ThemeMode;
      status: 'active' | 'invited' | 'suspended';
      email_verified_at: Date | string | null;
      password_changed_at: Date | string | null;
      last_login_at: Date | string | null;
      failed_login_attempts: number;
      locked_until: Date | string | null;
      created_at: Date | string;
      updated_at: Date | string;
      sub_plan_code: string | null;
      sub_name_vi: string | null;
      sub_name_en: string | null;
      sub_status: string | null;
      sub_period_end: Date | string | null;
    }>(
      `SELECT p.id, p.email, p.full_name, p.role_id, r.code AS role_code, p.plan_tier,
              p.avatar_url, p.preferred_locale, p.preferred_theme, p.status,
              p.email_verified_at, p.password_changed_at, p.last_login_at,
              p.failed_login_attempts, p.locked_until, p.created_at, p.updated_at,
              pl.code AS sub_plan_code, pl.name_vi AS sub_name_vi, pl.name_en AS sub_name_en,
              s.status AS sub_status, s.current_period_end AS sub_period_end
       FROM public.profiles p
       INNER JOIN public.roles r ON r.id = p.role_id
       LEFT JOIN LATERAL (
         SELECT sub.plan_id, sub.status, sub.current_period_end
         FROM public.subscriptions sub
         WHERE sub.profile_id = p.id AND sub.deleted_at IS NULL
         ORDER BY sub.created_at DESC
         LIMIT 1
       ) s ON TRUE
       LEFT JOIN public.plans pl ON pl.id = s.plan_id
       WHERE p.id = $1 AND p.deleted_at IS NULL
       LIMIT 1`,
      [profileId],
    );

    const row = res.rows[0];
    if (!row) return null;

    const subscription = row.sub_plan_code
      ? {
          planCode: row.sub_plan_code,
          planName: {
            vi: row.sub_name_vi ?? row.sub_plan_code,
            en: row.sub_name_en ?? row.sub_plan_code,
          },
          status: row.sub_status ?? 'active',
          currentPeriodEnd: toIso(row.sub_period_end),
        }
      : null;

    return mapAccountToAuthUser(
      {
        id: row.id,
        email: row.email,
        fullName: row.full_name,
        roleId: row.role_id,
        roleCode: row.role_code,
        planTier: row.plan_tier,
        avatarUrl: row.avatar_url,
        preferredLocale: row.preferred_locale,
        preferredTheme: row.preferred_theme,
        status: row.status,
        emailVerifiedAt: toIso(row.email_verified_at),
        passwordChangedAt: toIso(row.password_changed_at),
        lastLoginAt: toIso(row.last_login_at),
        failedLoginAttempts: row.failed_login_attempts,
        lockedUntil: toIso(row.locked_until),
        createdAt: new Date(row.created_at).toISOString(),
        updatedAt: new Date(row.updated_at).toISOString(),
      },
      subscription,
    );
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to load user profile.');
  }
}

export async function recordFailedLoginAttempt(profileId: string, maxAttempts = 5, lockMinutes = 15): Promise<void> {
  try {
    await dbQuery(
      `UPDATE public.profiles
       SET failed_login_attempts = failed_login_attempts + 1,
           locked_until = CASE
             WHEN failed_login_attempts + 1 >= $2
             THEN NOW() + ($3 * INTERVAL '1 minute')
             ELSE locked_until
           END
       WHERE id = $1`,
      [profileId, maxAttempts, lockMinutes],
    );
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to record login attempt.');
  }
}

export async function resetFailedLoginAndTouchLastLogin(profileId: string): Promise<void> {
  try {
    await dbQuery(
      `UPDATE public.profiles
       SET failed_login_attempts = 0,
           locked_until = NULL,
           last_login_at = NOW()
       WHERE id = $1`,
      [profileId],
    );
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to update login state.');
  }
}

export async function createUserSession(input: {
  profileId: string;
  familyId: string;
  accessTokenHash: string;
  refreshTokenHash: string;
  expiresAt: Date;
  refreshExpiresAt: Date;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<{ id: string }> {
  try {
    const res = await dbQuery<{ id: string }>(
      `INSERT INTO public.user_sessions (
         profile_id, family_id, access_token_hash, refresh_token_hash,
         expires_at, refresh_expires_at, ip_address, user_agent
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        input.profileId,
        input.familyId,
        input.accessTokenHash,
        input.refreshTokenHash,
        input.expiresAt.toISOString(),
        input.refreshExpiresAt.toISOString(),
        input.ipAddress?.slice(0, 64) ?? null,
        input.userAgent?.slice(0, 300) ?? null,
      ],
    );
    return { id: res.rows[0].id };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to create session.');
  }
}

export async function findActiveSessionByAccessTokenHash(
  accessTokenHash: string,
): Promise<SessionLookupRow | null> {
  try {
    const res = await dbQuery<{
      session_id: string;
      family_id: string;
      profile_id: string;
      email: string;
      role_code: RoleCode;
      status: 'active' | 'invited' | 'suspended';
      email_verified_at: Date | string | null;
      expires_at: Date | string;
      refresh_expires_at: Date | string;
      revoked_at: Date | string | null;
    }>(
      `SELECT s.id AS session_id, s.family_id, s.profile_id, p.email, r.code AS role_code,
              p.status, p.email_verified_at, s.expires_at, s.refresh_expires_at, s.revoked_at
       FROM public.user_sessions s
       INNER JOIN public.profiles p ON p.id = s.profile_id
       INNER JOIN public.roles r ON r.id = p.role_id
       WHERE s.access_token_hash = $1
         AND s.revoked_at IS NULL
         AND s.expires_at > NOW()
         AND p.deleted_at IS NULL
       LIMIT 1`,
      [accessTokenHash],
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      sessionId: row.session_id,
      familyId: row.family_id,
      profileId: row.profile_id,
      email: row.email,
      roleCode: row.role_code,
      status: row.status,
      emailVerifiedAt: toIso(row.email_verified_at),
      expiresAt: new Date(row.expires_at).toISOString(),
      refreshExpiresAt: new Date(row.refresh_expires_at).toISOString(),
      revokedAt: toIso(row.revoked_at),
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to resolve session.');
  }
}

export async function findSessionByRefreshTokenHash(
  refreshTokenHash: string,
): Promise<RefreshLookupRow | null> {
  try {
    const res = await dbQuery<{
      session_id: string;
      family_id: string;
      profile_id: string;
      email: string;
      role_code: RoleCode;
      status: 'active' | 'invited' | 'suspended';
      email_verified_at: Date | string | null;
      expires_at: Date | string;
      refresh_expires_at: Date | string;
      revoked_at: Date | string | null;
      replaced_by_id: string | null;
    }>(
      `SELECT s.id AS session_id, s.family_id, s.profile_id, p.email, r.code AS role_code,
              p.status, p.email_verified_at, s.expires_at, s.refresh_expires_at,
              s.revoked_at, s.replaced_by_id
       FROM public.user_sessions s
       INNER JOIN public.profiles p ON p.id = s.profile_id
       INNER JOIN public.roles r ON r.id = p.role_id
       WHERE s.refresh_token_hash = $1 AND p.deleted_at IS NULL
       LIMIT 1`,
      [refreshTokenHash],
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      sessionId: row.session_id,
      familyId: row.family_id,
      profileId: row.profile_id,
      email: row.email,
      roleCode: row.role_code,
      status: row.status,
      emailVerifiedAt: toIso(row.email_verified_at),
      expiresAt: new Date(row.expires_at).toISOString(),
      refreshExpiresAt: new Date(row.refresh_expires_at).toISOString(),
      revokedAt: toIso(row.revoked_at),
      replacedById: row.replaced_by_id,
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to lookup refresh session.');
  }
}

export async function rotateUserSession(input: {
  oldSessionId: string;
  profileId: string;
  familyId: string;
  newAccessTokenHash: string;
  newRefreshTokenHash: string;
  expiresAt: Date;
  refreshExpiresAt: Date;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<{ id: string }> {
  try {
    return await withTransaction(async (tx) => {
      const inserted = await tx.query<{ id: string }>(
        `INSERT INTO public.user_sessions (
           profile_id, family_id, access_token_hash, refresh_token_hash,
           expires_at, refresh_expires_at, ip_address, user_agent
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
        [
          input.profileId,
          input.familyId,
          input.newAccessTokenHash,
          input.newRefreshTokenHash,
          input.expiresAt.toISOString(),
          input.refreshExpiresAt.toISOString(),
          input.ipAddress?.slice(0, 64) ?? null,
          input.userAgent?.slice(0, 300) ?? null,
        ],
      );
      const newId = inserted.rows[0].id;
      await tx.query(
        `UPDATE public.user_sessions
         SET revoked_at = NOW(), replaced_by_id = $2
         WHERE id = $1`,
        [input.oldSessionId, newId],
      );
      return { id: newId };
    });
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to rotate session.');
  }
}

export async function revokeSessionById(sessionId: string): Promise<void> {
  try {
    await dbQuery(
      `UPDATE public.user_sessions SET revoked_at = NOW() WHERE id = $1 AND revoked_at IS NULL`,
      [sessionId],
    );
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to revoke session.');
  }
}

export async function revokeSessionFamily(familyId: string): Promise<void> {
  try {
    await dbQuery(
      `UPDATE public.user_sessions SET revoked_at = NOW() WHERE family_id = $1 AND revoked_at IS NULL`,
      [familyId],
    );
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to revoke session family.');
  }
}

export async function revokeAllUserSessions(profileId: string, exceptSessionId?: string): Promise<void> {
  try {
    if (exceptSessionId) {
      await dbQuery(
        `UPDATE public.user_sessions
         SET revoked_at = NOW()
         WHERE profile_id = $1 AND id <> $2 AND revoked_at IS NULL`,
        [profileId, exceptSessionId],
      );
    } else {
      await dbQuery(
        `UPDATE public.user_sessions
         SET revoked_at = NOW()
         WHERE profile_id = $1 AND revoked_at IS NULL`,
        [profileId],
      );
    }
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to revoke user sessions.');
  }
}

export async function createOneTimeToken(input: {
  profileId: string;
  tokenType: 'email_verification' | 'password_reset';
  tokenHash: string;
  expiresAt: Date;
}): Promise<void> {
  try {
    await withTransaction(async (tx) => {
      // Invalidate any older unused tokens of the same type for this user.
      await tx.query(
        `UPDATE public.auth_tokens
         SET used_at = NOW()
         WHERE profile_id = $1 AND token_type = $2 AND used_at IS NULL`,
        [input.profileId, input.tokenType],
      );
      await tx.query(
        `INSERT INTO public.auth_tokens (profile_id, token_type, token_hash, expires_at)
         VALUES ($1, $2, $3, $4)`,
        [input.profileId, input.tokenType, input.tokenHash, input.expiresAt.toISOString()],
      );
    });
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to create verification token.');
  }
}

export async function findActiveOneTimeToken(
  tokenHash: string,
  tokenType: 'email_verification' | 'password_reset',
): Promise<TokenLookupRow | null> {
  try {
    const res = await dbQuery<{
      id: string;
      profile_id: string;
      token_type: 'email_verification' | 'password_reset';
      expires_at: Date | string;
      used_at: Date | string | null;
      email: string;
      full_name: string;
      preferred_locale: Locale;
    }>(
      `SELECT t.id, t.profile_id, t.token_type, t.expires_at, t.used_at,
              p.email, p.full_name, p.preferred_locale
       FROM public.auth_tokens t
       INNER JOIN public.profiles p ON p.id = t.profile_id
       WHERE t.token_hash = $1
         AND t.token_type = $2
         AND t.used_at IS NULL
         AND t.expires_at > NOW()
         AND p.deleted_at IS NULL
       LIMIT 1`,
      [tokenHash, tokenType],
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      profileId: row.profile_id,
      tokenType: row.token_type,
      expiresAt: new Date(row.expires_at).toISOString(),
      usedAt: toIso(row.used_at),
      email: row.email,
      fullName: row.full_name,
      preferredLocale: row.preferred_locale,
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to validate token.');
  }
}

export async function markEmailVerifiedByToken(tokenId: string, profileId: string): Promise<void> {
  try {
    await withTransaction(async (tx) => {
      await tx.query(`UPDATE public.auth_tokens SET used_at = NOW() WHERE id = $1`, [tokenId]);
      await tx.query(
        `UPDATE public.profiles SET email_verified_at = COALESCE(email_verified_at, NOW()) WHERE id = $1`,
        [profileId],
      );
    });
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to verify email.');
  }
}

export async function resetPasswordByToken(
  tokenId: string,
  profileId: string,
  newPasswordHash: string,
): Promise<void> {
  try {
    await withTransaction(async (tx) => {
      await tx.query(`UPDATE public.auth_tokens SET used_at = NOW() WHERE id = $1`, [tokenId]);
      await tx.query(
        `UPDATE public.auth_credentials SET password_hash = $2, algorithm = 'argon2id' WHERE profile_id = $1`,
        [profileId, newPasswordHash],
      );
      await tx.query(
        `UPDATE public.profiles
         SET password_changed_at = NOW(), failed_login_attempts = 0, locked_until = NULL
         WHERE id = $1`,
        [profileId],
      );
      await tx.query(
        `UPDATE public.user_sessions SET revoked_at = NOW() WHERE profile_id = $1 AND revoked_at IS NULL`,
        [profileId],
      );
    });
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to reset password.');
  }
}

export async function updatePasswordAndRevokeOtherSessions(
  profileId: string,
  newPasswordHash: string,
  keepSessionId?: string,
): Promise<void> {
  try {
    await withTransaction(async (tx) => {
      await tx.query(
        `UPDATE public.auth_credentials SET password_hash = $2, algorithm = 'argon2id' WHERE profile_id = $1`,
        [profileId, newPasswordHash],
      );
      await tx.query(`UPDATE public.profiles SET password_changed_at = NOW() WHERE id = $1`, [
        profileId,
      ]);
      if (keepSessionId) {
        await tx.query(
          `UPDATE public.user_sessions
           SET revoked_at = NOW()
           WHERE profile_id = $1 AND id <> $2 AND revoked_at IS NULL`,
          [profileId, keepSessionId],
        );
      } else {
        await tx.query(
          `UPDATE public.user_sessions SET revoked_at = NOW() WHERE profile_id = $1 AND revoked_at IS NULL`,
          [profileId],
        );
      }
    });
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to update password.');
  }
}

export async function updateProfileSelf(
  profileId: string,
  input: { fullName: string; preferredLocale: Locale; preferredTheme?: ThemeMode },
): Promise<AuthUser | null> {
  try {
    await dbQuery(
      `UPDATE public.profiles
       SET full_name = $2,
           preferred_locale = $3,
           preferred_theme = COALESCE($4, preferred_theme)
       WHERE id = $1 AND deleted_at IS NULL`,
      [profileId, input.fullName, input.preferredLocale, input.preferredTheme ?? null],
    );
    return findProfileByIdWithSubscription(profileId);
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to update profile.');
  }
}

export async function listActiveSessionsForUser(profileId: string): Promise<
  Array<{
    id: string;
    ipAddress: string | null;
    userAgent: string | null;
    lastSeenAt: string;
    expiresAt: string;
  }>
> {
  try {
    const res = await dbQuery<{
      id: string;
      ip_address: string | null;
      user_agent: string | null;
      last_seen_at: Date | string;
      expires_at: Date | string;
    }>(
      `SELECT id, ip_address, user_agent, last_seen_at, expires_at
       FROM public.user_sessions
       WHERE profile_id = $1 AND revoked_at IS NULL AND expires_at > NOW()
       ORDER BY last_seen_at DESC
       LIMIT 20`,
      [profileId],
    );
    return res.rows.map((r) => ({
      id: r.id,
      ipAddress: r.ip_address,
      userAgent: r.user_agent,
      lastSeenAt: new Date(r.last_seen_at).toISOString(),
      expiresAt: new Date(r.expires_at).toISOString(),
    }));
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to list sessions.');
  }
}

export async function listRecentSecurityEventsForUser(profileId: string): Promise<
  Array<{
    action: string;
    status: string;
    ipAddress: string | null;
    createdAt: string;
  }>
> {
  try {
    const res = await dbQuery<{
      action: string;
      status: string;
      ip_address: string | null;
      created_at: Date | string;
    }>(
      `SELECT action, status, ip_address, created_at
       FROM public.audit_logs
       WHERE (actor_id = $1 OR entity_id = $1)
       ORDER BY created_at DESC
       LIMIT 15`,
      [profileId],
    );
    return res.rows.map((r) => ({
      action: r.action,
      status: r.status,
      ipAddress: r.ip_address,
      createdAt: new Date(r.created_at).toISOString(),
    }));
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to list security events.');
  }
}

export async function listAdminUsersDirectory(limit = 50): Promise<AdminUserSummary[]> {
  try {
    const safeLimit = Math.min(Math.max(limit, 1), 200);
    const res = await dbQuery<{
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
       WHERE p.deleted_at IS NULL
       ORDER BY p.created_at DESC
       LIMIT $1`,
      [safeLimit],
    );
    return res.rows.map((row) => ({
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      role: row.role_code,
      planTier: row.plan_tier,
      status: row.status,
      emailVerified: Boolean(row.email_verified_at),
      lastLoginAt: toIso(row.last_login_at),
      createdAt: new Date(row.created_at).toISOString(),
    }));
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to list users.');
  }
}

export async function updateUserRoleByAdmin(
  targetProfileId: string,
  newRoleCode: 'user' | 'admin' | 'super_admin',
): Promise<AdminUserSummary | null> {
  try {
    const roleRes = await dbQuery<{ id: string }>(
      `SELECT id FROM public.roles WHERE code = $1 AND deleted_at IS NULL LIMIT 1`,
      [newRoleCode],
    );
    const role = roleRes.rows[0];
    if (!role) {
      return null;
    }

    const updated = await dbQuery<{ id: string }>(
      `UPDATE public.profiles
       SET role_id = $2
       WHERE id = $1 AND deleted_at IS NULL
       RETURNING id`,
      [targetProfileId, role.id],
    );
    if (!updated.rows[0]) {
      return null;
    }

    const refreshed = await findProfileByIdWithSubscription(targetProfileId);
    if (!refreshed) return null;

    return {
      id: refreshed.id,
      email: refreshed.email,
      fullName: refreshed.fullName,
      role: refreshed.role,
      planTier: refreshed.planTier,
      status: refreshed.status,
      emailVerified: refreshed.emailVerified,
      lastLoginAt: refreshed.lastLoginAt,
      createdAt: refreshed.createdAt,
    };
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to update user role.');
  }
}
