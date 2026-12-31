import { useCallback, useMemo, useState } from 'react';
import { useApp } from '../../hooks/useAppContext';
import { useAuth } from '../../hooks/useAuth';
import type { ToolRecord } from '../../types';
import {
  resolveEffectivePlanTier,
  resolveToolLimits,
  type DevToolSlug,
  type EffectivePlanTier,
  type ToolQuotaInfo,
} from './types';

export interface UsageTrackResult {
  blockedByQuota: boolean;
  message?: string;
}

export function useToolUsage(slug: DevToolSlug, tool?: ToolRecord) {
  const { locale } = useApp();
  const { user, apiFetch, databaseConfigured } = useAuth();

  const effectiveTier: EffectivePlanTier = useMemo(
    () => resolveEffectivePlanTier(user?.planTier),
    [user?.planTier],
  );

  const limits = useMemo(
    () =>
      resolveToolLimits(
        slug,
        effectiveTier,
        {
          freeDailyLimit: tool?.freeDailyLimit,
          proDailyLimit: tool?.proDailyLimit,
        },
        tool?.tier,
      ),
    [slug, effectiveTier, tool?.freeDailyLimit, tool?.proDailyLimit, tool?.tier],
  );

  const [quota, setQuota] = useState<ToolQuotaInfo | null>(null);
  const [quotaBlockedMessage, setQuotaBlockedMessage] = useState<string | null>(null);
  const [sessionRuns, setSessionRuns] = useState(0);

  const trackUsage = useCallback(
    async (
      action: string,
      status: 'succeeded' | 'failed',
      durationMs: number,
    ): Promise<UsageTrackResult> => {
      setSessionRuns((prev) => prev + 1);
      setQuotaBlockedMessage(null);

      if (!databaseConfigured) {
        return { blockedByQuota: false };
      }

      try {
        const res = await apiFetch<{
          recorded: boolean;
          eventId: string;
          quota: ToolQuotaInfo;
        }>('/api/v1/analytics/events', {
          method: 'POST',
          body: JSON.stringify({
            toolSlug: slug,
            action,
            locale,
            status,
            durationMs: Math.max(0, Math.round(durationMs)),
          }),
        });

        if (res.ok && res.data?.quota) {
          setQuota(res.data.quota);
          return { blockedByQuota: false };
        }

        // Ignore cleanly when PostgreSQL is not configured in preview environments
        if (res.error?.code === 'DATABASE_NOT_CONFIGURED' || res.status === 503 || res.status === 0) {
          return { blockedByQuota: false };
        }

        if (res.status === 429 && res.error?.code === 'TOOL_DAILY_LIMIT_EXCEEDED') {
          const details = res.error.details;
          const used = Number(details?.usedToday ?? limits.defaultDailyQuota);
          const limit = Number(details?.dailyLimit ?? limits.defaultDailyQuota);
          setQuota({
            tier: effectiveTier,
            usedToday: used,
            dailyLimit: limit,
            remaining: 0,
          });
          const msg =
            locale === 'vi'
              ? `Bạn đã đạt giới hạn ${limit} lượt/ngày cho công cụ này trên gói ${effectiveTier === 'pro' ? 'Pro' : 'Free'}.`
              : `You have reached the ${limit}/day limit for this tool on the ${effectiveTier === 'pro' ? 'Pro' : 'Free'} plan.`;
          setQuotaBlockedMessage(msg);
          return { blockedByQuota: true, message: msg };
        }
      } catch {
        // Never block local client-side execution due to transient telemetry failures
      }

      return { blockedByQuota: false };
    },
    [apiFetch, databaseConfigured, effectiveTier, limits.defaultDailyQuota, locale, slug],
  );

  return {
    effectiveTier,
    limits,
    quota,
    quotaBlockedMessage,
    sessionRuns,
    trackUsage,
    clearQuotaMessage: useCallback(() => setQuotaBlockedMessage(null), []),
  };
}
