import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import { closeDatabasePool, type DatabaseAdapter, type DbClientLike, isDatabaseConfigured, withTransaction } from './client';
import { SEED_CATEGORIES, SEED_PLANS, SEED_ROLES, SEED_SETTINGS, SEED_TOOLS } from './seedData';

const __filename = fileURLToPath(import.meta.url);

export interface SeedResult {
  roles: number;
  plans: number;
  planFeatures: number;
  categories: number;
  tools: number;
  toolTranslations: number;
  settings: number;
}

async function seedWithClient(tx: DbClientLike): Promise<SeedResult> {
  // 1. Roles (NO default admin account with a public password!)
  for (const role of SEED_ROLES) {
    await tx.query(
      `INSERT INTO public.roles (code, name, description, permissions, is_system, deleted_at)
       VALUES ($1, $2, $3, $4::jsonb, TRUE, NULL)
       ON CONFLICT (code) DO UPDATE SET
         name = EXCLUDED.name,
         description = EXCLUDED.description,
         permissions = EXCLUDED.permissions,
         is_system = TRUE,
         deleted_at = NULL`,
      [role.code, role.name, role.description, JSON.stringify(role.permissions)],
    );
  }

  // 2. Plans & Plan Features
  let planFeaturesCount = 0;
  for (const plan of SEED_PLANS) {
    const planRes = await tx.query<{ id: string }>(
      `INSERT INTO public.plans (
         code, tier, name_vi, name_en, description_vi, description_en,
         billing_interval, price_usd_cents, price_vnd, currency,
         is_active, is_public, is_recommended, sort_order, deleted_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NULL)
       ON CONFLICT (code) DO UPDATE SET
         tier = EXCLUDED.tier,
         name_vi = EXCLUDED.name_vi,
         name_en = EXCLUDED.name_en,
         description_vi = EXCLUDED.description_vi,
         description_en = EXCLUDED.description_en,
         billing_interval = EXCLUDED.billing_interval,
         price_usd_cents = EXCLUDED.price_usd_cents,
         price_vnd = EXCLUDED.price_vnd,
         currency = EXCLUDED.currency,
         is_active = EXCLUDED.is_active,
         is_public = EXCLUDED.is_public,
         is_recommended = EXCLUDED.is_recommended,
         sort_order = EXCLUDED.sort_order,
         deleted_at = NULL
       RETURNING id`,
      [
        plan.code,
        plan.tier,
        plan.nameVi,
        plan.nameEn,
        plan.descriptionVi,
        plan.descriptionEn,
        plan.billingInterval,
        plan.priceUsdCents,
        plan.priceVnd,
        plan.currency,
        plan.isActive,
        plan.isPublic,
        plan.isRecommended,
        plan.sortOrder,
      ],
    );

    const planId = planRes.rows[0].id;
    for (const feature of plan.features) {
      await tx.query(
        `INSERT INTO public.plan_features (
           plan_id, feature_key, label_vi, label_en, value_json, is_included, sort_order
         )
         VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)
         ON CONFLICT (plan_id, feature_key) DO UPDATE SET
           label_vi = EXCLUDED.label_vi,
           label_en = EXCLUDED.label_en,
           value_json = EXCLUDED.value_json,
           is_included = EXCLUDED.is_included,
           sort_order = EXCLUDED.sort_order`,
        [
          planId,
          feature.featureKey,
          feature.labelVi,
          feature.labelEn,
          JSON.stringify(feature.valueJson),
          feature.isIncluded,
          feature.sortOrder,
        ],
      );
      planFeaturesCount += 1;
    }
  }

  // 3. Categories (8 baseline groups)
  const categoryIds = new Map<string, string>();
  for (const cat of SEED_CATEGORIES) {
    const catRes = await tx.query<{ id: string }>(
      `INSERT INTO public.categories (
         slug, icon_name, name_vi, name_en, description_vi, description_en,
         sort_order, is_active, deleted_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE, NULL)
       ON CONFLICT (slug) DO UPDATE SET
         icon_name = EXCLUDED.icon_name,
         name_vi = EXCLUDED.name_vi,
         name_en = EXCLUDED.name_en,
         description_vi = EXCLUDED.description_vi,
         description_en = EXCLUDED.description_en,
         sort_order = EXCLUDED.sort_order,
         is_active = TRUE,
         deleted_at = NULL
       RETURNING id`,
      [
        cat.slug,
        cat.iconName,
        cat.nameVi,
        cat.nameEn,
        cat.descriptionVi,
        cat.descriptionEn,
        cat.sortOrder,
      ],
    );
    categoryIds.set(cat.slug, catRes.rows[0].id);
  }

  // 4. Tools & Bilingual Translations
  let translationCount = 0;
  for (const tool of SEED_TOOLS) {
    const categoryId = categoryIds.get(tool.categorySlug);
    if (!categoryId) {
      throw new Error(`Seed integrity error: missing category "${tool.categorySlug}" for tool "${tool.slug}".`);
    }

    const toolRes = await tx.query<{ id: string }>(
      `INSERT INTO public.tools (
         category_id, slug, icon_name, tier, status,
         is_featured, is_popular, is_new, usage_label_vi, usage_label_en,
         sort_order, published_at, deleted_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::timestamptz, NULL)
       ON CONFLICT (slug) DO UPDATE SET
         category_id = EXCLUDED.category_id,
         icon_name = EXCLUDED.icon_name,
         tier = EXCLUDED.tier,
         status = EXCLUDED.status,
         is_featured = EXCLUDED.is_featured,
         is_popular = EXCLUDED.is_popular,
         is_new = EXCLUDED.is_new,
         usage_label_vi = EXCLUDED.usage_label_vi,
         usage_label_en = EXCLUDED.usage_label_en,
         sort_order = EXCLUDED.sort_order,
         published_at = EXCLUDED.published_at,
         deleted_at = NULL
       RETURNING id`,
      [
        categoryId,
        tool.slug,
        tool.iconName,
        tool.tier,
        tool.status,
        tool.isFeatured,
        tool.isPopular,
        tool.isNew,
        tool.usageLabelVi,
        tool.usageLabelEn,
        tool.sortOrder,
        tool.publishedAt,
      ],
    );

    const toolId = toolRes.rows[0].id;
    for (const tr of tool.translations) {
      await tx.query(
        `INSERT INTO public.tool_translations (
           tool_id, locale, title, short_description, overview,
           meta_title, meta_description, keywords, capabilities, input_label, output_label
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
          toolId,
          tr.locale,
          tr.title,
          tr.shortDescription,
          tr.overview,
          tr.metaTitle,
          tr.metaDescription,
          JSON.stringify(tr.keywords),
          JSON.stringify(tr.capabilities),
          tr.inputLabel,
          tr.outputLabel,
        ],
      );
      translationCount += 1;
    }
  }

  // 5. Non-secret baseline settings
  for (const setting of SEED_SETTINGS) {
    await tx.query(
      `INSERT INTO public.system_settings (
         setting_key, setting_group, setting_value, description, is_public
       )
       VALUES ($1, $2, $3::jsonb, $4, $5)
       ON CONFLICT (setting_key) DO NOTHING`,
      [
        setting.key,
        setting.group,
        JSON.stringify(setting.value),
        setting.description,
        setting.isPublic,
      ],
    );
  }

  return {
    roles: SEED_ROLES.length,
    plans: SEED_PLANS.length,
    planFeatures: planFeaturesCount,
    categories: SEED_CATEGORIES.length,
    tools: SEED_TOOLS.length,
    toolTranslations: translationCount,
    settings: SEED_SETTINGS.length,
  };
}

/**
 * Idempotent database seeder. Safe to run repeatedly without creating duplicate rows.
 */
export async function runSeed(options: { adapter?: DatabaseAdapter } = {}): Promise<SeedResult> {
  if (options.adapter) {
    return options.adapter.withTransaction((tx) => seedWithClient(tx));
  }
  if (!isDatabaseConfigured()) {
    throw new Error('DATABASE_URL is not configured. Set DATABASE_URL before running seed.');
  }
  return withTransaction((tx) => seedWithClient(tx));
}

const isDirectCli =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectCli) {
  runSeed()
    .then((res) => {
      console.log(
        JSON.stringify({
          level: 'info',
          message: 'seed_completed',
          ...res,
        }),
      );
      return closeDatabasePool();
    })
    .catch(async (err) => {
      console.error(
        JSON.stringify({
          level: 'error',
          message: 'seed_failed',
          error: err instanceof Error ? err.message : 'Unknown seed error',
        }),
      );
      await closeDatabasePool();
      process.exit(1);
    });
}
