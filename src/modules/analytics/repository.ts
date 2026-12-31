import { dbQuery, withTransaction } from '../../../database/client';
import { sanitizeAuditRecord } from '../shared/auditSanitizer';
import { mapDatabaseError } from '../shared/errors';

export interface ToolUsageQuotaResult {
  recorded: boolean;
  quotaExceeded: boolean;
  toolNotFound?: boolean;
  eventId?: string;
  tier: 'free' | 'pro';
  usedToday: number;
  dailyLimit: number;
  remaining: number;
}

export async function recordToolUsage(input: {
  toolId: string;
  profileId?: string | null;
  action: string;
  locale: 'vi' | 'en';
  status?: 'started' | 'succeeded' | 'failed';
  durationMs?: number | null;
}): Promise<string> {
  try {
    const res = await dbQuery<{ id: string }>(
      `INSERT INTO public.tool_usage (tool_id, profile_id, action, locale, status, duration_ms)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [
        input.toolId,
        input.profileId ?? null,
        input.action,
        input.locale,
        input.status ?? 'succeeded',
        input.durationMs ?? null,
      ],
    );
    return res.rows[0].id;
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to record tool usage.');
  }
}

/**
 * Records a metadata-only tool usage event (never stores user input/output data)
 * and enforces configured daily Free/Pro quota for authenticated accounts.
 */
export async function recordToolUsageEventWithQuota(input: {
  toolSlug: string;
  profileId?: string | null;
  action: string;
  locale: 'vi' | 'en';
  status: 'started' | 'succeeded' | 'failed';
  durationMs?: number | null;
}): Promise<ToolUsageQuotaResult> {
  try {
    return await withTransaction(async (tx) => {
      const toolRes = await tx.query<{
        id: string;
        tier: 'free' | 'pro';
        status: string;
        free_daily_limit: number | null;
        pro_daily_limit: number | null;
      }>(
        `SELECT id, tier, status, free_daily_limit, pro_daily_limit
         FROM public.tools
         WHERE slug = $1 AND deleted_at IS NULL
         LIMIT 1`,
        [input.toolSlug],
      );

      const tool = toolRes.rows[0];
      if (!tool || tool.status === 'archived') {
        return {
          recorded: false,
          quotaExceeded: false,
          toolNotFound: true,
          tier: 'free',
          usedToday: 0,
          dailyLimit: 0,
          remaining: 0,
        };
      }

      const settingsRes = await tx.query<{ setting_key: string; setting_value: unknown }>(
        `SELECT setting_key, setting_value
         FROM public.system_settings
         WHERE setting_key IN ('limits.free_daily_quota', 'limits.pro_daily_quota')`,
      );
      const settingsMap = new Map(settingsRes.rows.map((r) => [r.setting_key, r.setting_value]));
      const defaultFreeQuota = Number(settingsMap.get('limits.free_daily_quota') ?? 20);
      const defaultProQuota = Number(settingsMap.get('limits.pro_daily_quota') ?? 500);

      let tier: 'free' | 'pro' = 'free';
      let usedToday = 0;

      if (input.profileId) {
        const profileRes = await tx.query<{ plan_tier: string }>(
          `SELECT plan_tier FROM public.profiles WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
          [input.profileId],
        );
        const rawPlan = profileRes.rows[0]?.plan_tier;
        if (rawPlan === 'pro' || rawPlan === 'team') {
          tier = 'pro';
        }

        const usedRes = await tx.query<{ cnt: string | number }>(
          `SELECT COUNT(*)::int AS cnt
           FROM public.tool_usage
           WHERE profile_id = $1
             AND tool_id = $2
             AND created_at >= DATE_TRUNC('day', NOW())`,
          [input.profileId, tool.id],
        );
        usedToday = Number(usedRes.rows[0]?.cnt ?? 0);
      }

      const configuredToolLimit = tier === 'pro' ? tool.pro_daily_limit : tool.free_daily_limit;
      const dailyLimit =
        typeof configuredToolLimit === 'number' && configuredToolLimit >= 0
          ? configuredToolLimit
          : tier === 'pro'
            ? Number.isFinite(defaultProQuota) && defaultProQuota >= 0 ? defaultProQuota : 500
            : Number.isFinite(defaultFreeQuota) && defaultFreeQuota >= 0 ? defaultFreeQuota : 20;

      if (input.profileId && usedToday >= dailyLimit) {
        return {
          recorded: false,
          quotaExceeded: true,
          tier,
          usedToday,
          dailyLimit,
          remaining: 0,
        };
      }

      const inserted = await tx.query<{ id: string }>(
        `INSERT INTO public.tool_usage (tool_id, profile_id, action, locale, status, duration_ms)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [
          tool.id,
          input.profileId ?? null,
          input.action,
          input.locale,
          input.status,
          input.durationMs ?? null,
        ],
      );

      await tx.query(
        `UPDATE public.tools
         SET usage_count = usage_count + 1
         WHERE id = $1`,
        [tool.id],
      );

      const nextUsed = input.profileId ? usedToday + 1 : usedToday;
      return {
        recorded: true,
        quotaExceeded: false,
        eventId: inserted.rows[0].id,
        tier,
        usedToday: nextUsed,
        dailyLimit,
        remaining: input.profileId ? Math.max(0, dailyLimit - nextUsed) : dailyLimit,
      };
    });
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to record tool usage event.');
  }
}

export async function addToolFavorite(profileId: string, toolId: string): Promise<string> {
  try {
    const res = await dbQuery<{ id: string }>(
      `INSERT INTO public.tool_favorites (profile_id, tool_id)
       VALUES ($1, $2)
       ON CONFLICT (profile_id, tool_id) DO UPDATE SET updated_at = NOW()
       RETURNING id`,
      [profileId, toolId],
    );
    return res.rows[0].id;
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to save tool favorite.');
  }
}

export async function writeAuditLog(input: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  requestId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  status?: 'success' | 'failure' | 'denied';
  changesJson?: Record<string, unknown>;
}): Promise<string> {
  try {
    const sanitized = sanitizeAuditRecord(input.changesJson);
    const res = await dbQuery<{ id: string }>(
      `INSERT INTO public.audit_logs (
         actor_id, action, entity_type, entity_id, request_id, ip_address, user_agent, status, changes_json
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)
       RETURNING id`,
      [
        input.actorId ?? null,
        input.action,
        input.entityType,
        input.entityId ?? null,
        input.requestId ?? null,
        input.ipAddress?.slice(0, 64) ?? null,
        input.userAgent?.slice(0, 300) ?? null,
        input.status ?? 'success',
        JSON.stringify(sanitized),
      ],
    );
    return res.rows[0].id;
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to write audit log.');
  }
}
