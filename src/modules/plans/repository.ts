import { dbQuery } from '../../../database/client';
import { mapDatabaseError } from '../shared/errors';

export interface PlanFeatureRecord {
  id: string;
  featureKey: string;
  label: { vi: string; en: string };
  value: unknown;
  isIncluded: boolean;
  sortOrder: number;
}

export interface PlanRecord {
  id: string;
  code: string;
  tier: 'free' | 'pro' | 'team';
  name: { vi: string; en: string };
  description: { vi: string; en: string };
  billingInterval: 'free' | 'month' | 'year';
  priceUsdCents: number;
  priceVnd: number;
  currency: string;
  isActive: boolean;
  isPublic: boolean;
  isRecommended: boolean;
  sortOrder: number;
  features: PlanFeatureRecord[];
}

interface PlanRow {
  id: string;
  code: string;
  tier: 'free' | 'pro' | 'team';
  name_vi: string;
  name_en: string;
  description_vi: string;
  description_en: string;
  billing_interval: 'free' | 'month' | 'year';
  price_usd_cents: number;
  price_vnd: number;
  currency: string;
  is_active: boolean;
  is_public: boolean;
  is_recommended: boolean;
  sort_order: number;
}

interface PlanFeatureRow {
  id: string;
  plan_id: string;
  feature_key: string;
  label_vi: string;
  label_en: string;
  value_json: unknown;
  is_included: boolean;
  sort_order: number;
}

export async function listPlans(options: { includeInactive?: boolean } = {}): Promise<PlanRecord[]> {
  try {
    const activeClause = options.includeInactive ? '' : 'AND is_active = TRUE AND is_public = TRUE';
    const plansRes = await dbQuery<PlanRow>(
      `SELECT
         id, code, tier, name_vi, name_en, description_vi, description_en,
         billing_interval, price_usd_cents, price_vnd, currency,
         is_active, is_public, is_recommended, sort_order
       FROM public.plans
       WHERE deleted_at IS NULL
         ${activeClause}
       ORDER BY sort_order ASC, price_usd_cents ASC`,
    );

    if (plansRes.rows.length === 0) {
      return [];
    }

    const planIds = plansRes.rows.map((p) => p.id);
    const featuresRes = await dbQuery<PlanFeatureRow>(
      `SELECT
         id, plan_id, feature_key, label_vi, label_en, value_json, is_included, sort_order
       FROM public.plan_features
       WHERE plan_id = ANY($1::uuid[])
       ORDER BY sort_order ASC, feature_key ASC`,
      [planIds],
    );

    const featureMap = new Map<string, PlanFeatureRecord[]>();
    for (const row of featuresRes.rows) {
      const list = featureMap.get(row.plan_id) ?? [];
      list.push({
        id: row.id,
        featureKey: row.feature_key,
        label: { vi: row.label_vi, en: row.label_en },
        value: row.value_json,
        isIncluded: row.is_included,
        sortOrder: row.sort_order,
      });
      featureMap.set(row.plan_id, list);
    }

    return plansRes.rows.map((row) => ({
      id: row.id,
      code: row.code,
      tier: row.tier,
      name: { vi: row.name_vi, en: row.name_en },
      description: { vi: row.description_vi, en: row.description_en },
      billingInterval: row.billing_interval,
      priceUsdCents: row.price_usd_cents,
      priceVnd: row.price_vnd,
      currency: row.currency,
      isActive: row.is_active,
      isPublic: row.is_public,
      isRecommended: row.is_recommended,
      sortOrder: row.sort_order,
      features: featureMap.get(row.id) ?? [],
    }));
  } catch (error) {
    throw mapDatabaseError(error, 'Failed to fetch plans.');
  }
}
