import type { Locale, ToolTier } from '../../types';

export type DevToolSlug =
  | 'json-formatter'
  | 'json-validator'
  | 'base64-encoder'
  | 'url-encoder'
  | 'uuid-generator'
  | 'hash-generator'
  | 'jwt-inspector'
  | 'regex-tester';

export type EffectivePlanTier = 'free' | 'pro';

export interface DevToolTierLimits {
  maxInputBytes: number;
  maxBatchCount: number;
  maxRegexMatches: number;
  defaultDailyQuota: number;
}

export const TOOL_SIZE_LIMITS: Record<DevToolSlug, Record<EffectivePlanTier, DevToolTierLimits>> = {
  'json-formatter': {
    free: { maxInputBytes: 128 * 1024, maxBatchCount: 1, maxRegexMatches: 0, defaultDailyQuota: 20 },
    pro: { maxInputBytes: 2 * 1024 * 1024, maxBatchCount: 1, maxRegexMatches: 0, defaultDailyQuota: 500 },
  },
  'json-validator': {
    free: { maxInputBytes: 128 * 1024, maxBatchCount: 1, maxRegexMatches: 0, defaultDailyQuota: 20 },
    pro: { maxInputBytes: 2 * 1024 * 1024, maxBatchCount: 1, maxRegexMatches: 0, defaultDailyQuota: 500 },
  },
  'base64-encoder': {
    // base64-encoder is marked tier: 'pro' in the catalog, so Free gets a smaller safe preview limit
    free: { maxInputBytes: 16 * 1024, maxBatchCount: 1, maxRegexMatches: 0, defaultDailyQuota: 10 },
    pro: { maxInputBytes: 2 * 1024 * 1024, maxBatchCount: 1, maxRegexMatches: 0, defaultDailyQuota: 500 },
  },
  'url-encoder': {
    free: { maxInputBytes: 64 * 1024, maxBatchCount: 1, maxRegexMatches: 0, defaultDailyQuota: 20 },
    pro: { maxInputBytes: 1 * 1024 * 1024, maxBatchCount: 1, maxRegexMatches: 0, defaultDailyQuota: 500 },
  },
  'uuid-generator': {
    free: { maxInputBytes: 16 * 1024, maxBatchCount: 20, maxRegexMatches: 0, defaultDailyQuota: 20 },
    pro: { maxInputBytes: 128 * 1024, maxBatchCount: 200, maxRegexMatches: 0, defaultDailyQuota: 500 },
  },
  'hash-generator': {
    free: { maxInputBytes: 256 * 1024, maxBatchCount: 1, maxRegexMatches: 0, defaultDailyQuota: 20 },
    pro: { maxInputBytes: 2 * 1024 * 1024, maxBatchCount: 1, maxRegexMatches: 0, defaultDailyQuota: 500 },
  },
  'jwt-inspector': {
    free: { maxInputBytes: 32 * 1024, maxBatchCount: 1, maxRegexMatches: 0, defaultDailyQuota: 20 },
    pro: { maxInputBytes: 256 * 1024, maxBatchCount: 1, maxRegexMatches: 0, defaultDailyQuota: 500 },
  },
  'regex-tester': {
    free: { maxInputBytes: 64 * 1024, maxBatchCount: 1, maxRegexMatches: 200, defaultDailyQuota: 20 },
    pro: { maxInputBytes: 512 * 1024, maxBatchCount: 1, maxRegexMatches: 1000, defaultDailyQuota: 500 },
  },
};

export interface LocalizedText {
  vi: string;
  en: string;
}

export interface EngineError {
  code: string;
  message: LocalizedText;
  line?: number;
  column?: number;
  position?: number;
  snippet?: string;
}

export type EngineResult<T> =
  | { ok: true; data: T; warnings?: LocalizedText[]; durationMs: number }
  | { ok: false; error: EngineError; durationMs: number };

export interface ToolQuotaInfo {
  tier: EffectivePlanTier;
  usedToday: number;
  dailyLimit: number;
  remaining: number;
}

export function getUtf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).byteLength;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes >= 10 * 1024 ? 1 : 2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function resolveEffectivePlanTier(planTier?: 'free' | 'pro' | 'team' | null): EffectivePlanTier {
  return planTier === 'pro' || planTier === 'team' ? 'pro' : 'free';
}

export function resolveToolLimits(
  slug: DevToolSlug,
  userTier: EffectivePlanTier,
  dbLimits?: { freeDailyLimit?: number | null; proDailyLimit?: number | null },
  catalogTier?: ToolTier,
): DevToolTierLimits {
  const base = TOOL_SIZE_LIMITS[slug][userTier];
  const configuredDaily =
    userTier === 'pro' ? dbLimits?.proDailyLimit : dbLimits?.freeDailyLimit;
  const dailyQuota =
    typeof configuredDaily === 'number' && configuredDaily >= 0
      ? configuredDaily
      : catalogTier === 'pro' && userTier === 'free'
        ? Math.min(base.defaultDailyQuota, 10)
        : base.defaultDailyQuota;

  return {
    ...base,
    defaultDailyQuota: dailyQuota,
  };
}

export function pickText(text: LocalizedText, locale: Locale): string {
  return text[locale];
}
