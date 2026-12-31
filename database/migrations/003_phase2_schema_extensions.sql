-- ToolNova Phase 2.1 – Schema Extensions (PostgreSQL / Supabase-ready)
-- Migration: 003_phase2_schema_extensions.sql
-- Purpose: Safely extend the Phase 1 schema with billing plans, plan features,
--          subscriptions, tool usage logs, favorites, audit logs, soft-delete
--          columns, translation metadata, and migration tracking.
-- Safety:  Additive & idempotent only. Does NOT drop tables or delete existing data.

-- 0. Migration tracking table (used by database/migrator.ts)
CREATE TABLE IF NOT EXISTS public.schema_migrations (
  version VARCHAR(120) PRIMARY KEY,
  filename VARCHAR(255) NOT NULL UNIQUE,
  checksum CHAR(64) NOT NULL,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1. Safely extend existing Phase 1 tables with soft-delete and rich metadata
ALTER TABLE public.roles
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

ALTER TABLE public.tools
  ADD COLUMN IF NOT EXISTS usage_label_vi VARCHAR(60),
  ADD COLUMN IF NOT EXISTS usage_label_en VARCHAR(60),
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

ALTER TABLE public.tool_translations
  ADD COLUMN IF NOT EXISTS capabilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS input_label VARCHAR(160),
  ADD COLUMN IF NOT EXISTS output_label VARCHAR(160);

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_roles_active
  ON public.roles(code) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_profiles_active
  ON public.profiles(email) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_categories_not_deleted
  ON public.categories(is_active, sort_order) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tools_not_deleted
  ON public.tools(category_id, tier, status, sort_order) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_blog_posts_not_deleted
  ON public.blog_posts(locale, status, published_at DESC NULLS LAST) WHERE deleted_at IS NULL;

-- 2. Plans (Free, Pro Monthly, Pro Yearly, future Team plans)
CREATE TABLE IF NOT EXISTS public.plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(40) NOT NULL UNIQUE,
  tier VARCHAR(20) NOT NULL DEFAULT 'free',
  name_vi VARCHAR(120) NOT NULL,
  name_en VARCHAR(120) NOT NULL,
  description_vi TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  billing_interval VARCHAR(20) NOT NULL DEFAULT 'free',
  price_usd_cents INTEGER NOT NULL DEFAULT 0,
  price_vnd INTEGER NOT NULL DEFAULT 0,
  currency VARCHAR(3) NOT NULL DEFAULT 'USD',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  is_recommended BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT plans_code_format CHECK (code ~ '^[a-z0-9_]+$'),
  CONSTRAINT plans_tier_check CHECK (tier IN ('free', 'pro', 'team')),
  CONSTRAINT plans_interval_check CHECK (billing_interval IN ('free', 'month', 'year')),
  CONSTRAINT plans_price_usd_non_negative CHECK (price_usd_cents >= 0),
  CONSTRAINT plans_price_vnd_non_negative CHECK (price_vnd >= 0)
);

CREATE INDEX IF NOT EXISTS idx_plans_public_active_sort
  ON public.plans(is_public, is_active, sort_order) WHERE deleted_at IS NULL;

DROP TRIGGER IF EXISTS trg_plans_updated_at ON public.plans;
CREATE TRIGGER trg_plans_updated_at
  BEFORE UPDATE ON public.plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Plan Features (Normalized feature entitlements per plan)
CREATE TABLE IF NOT EXISTS public.plan_features (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES public.plans(id) ON DELETE CASCADE,
  feature_key VARCHAR(80) NOT NULL,
  label_vi VARCHAR(200) NOT NULL,
  label_en VARCHAR(200) NOT NULL,
  value_json JSONB NOT NULL DEFAULT 'true'::jsonb,
  is_included BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT plan_features_key_format CHECK (feature_key ~ '^[a-z0-9_.-]+$'),
  CONSTRAINT plan_features_unique_plan_key UNIQUE (plan_id, feature_key)
);

CREATE INDEX IF NOT EXISTS idx_plan_features_plan_sort
  ON public.plan_features(plan_id, sort_order);

DROP TRIGGER IF EXISTS trg_plan_features_updated_at ON public.plan_features;
CREATE TRIGGER trg_plan_features_updated_at
  BEFORE UPDATE ON public.plan_features
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Subscriptions (User plan assignments; payment processing deferred to later phase)
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.plans(id) ON DELETE RESTRICT,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  provider VARCHAR(40) NOT NULL DEFAULT 'manual',
  provider_customer_id VARCHAR(160),
  provider_subscription_id VARCHAR(160),
  current_period_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
  canceled_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT subscriptions_status_check CHECK (
    status IN ('trialing', 'active', 'past_due', 'canceled', 'expired')
  )
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_profile_status
  ON public.subscriptions(profile_id, status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_subscriptions_plan_id
  ON public.subscriptions(plan_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_provider_sub_unique
  ON public.subscriptions(provider, provider_subscription_id)
  WHERE provider_subscription_id IS NOT NULL AND deleted_at IS NULL;

DROP TRIGGER IF EXISTS trg_subscriptions_updated_at ON public.subscriptions;
CREATE TRIGGER trg_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. Tool Usage (Tracks usage records without storing private user file contents)
CREATE TABLE IF NOT EXISTS public.tool_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tool_id UUID NOT NULL REFERENCES public.tools(id) ON DELETE CASCADE,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action VARCHAR(60) NOT NULL DEFAULT 'view',
  locale VARCHAR(5) NOT NULL DEFAULT 'vi',
  status VARCHAR(20) NOT NULL DEFAULT 'succeeded',
  duration_ms INTEGER,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT tool_usage_locale_check CHECK (locale IN ('vi', 'en')),
  CONSTRAINT tool_usage_status_check CHECK (status IN ('started', 'succeeded', 'failed')),
  CONSTRAINT tool_usage_duration_non_negative CHECK (duration_ms IS NULL OR duration_ms >= 0)
);

CREATE INDEX IF NOT EXISTS idx_tool_usage_tool_created
  ON public.tool_usage(tool_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tool_usage_profile_created
  ON public.tool_usage(profile_id, created_at DESC) WHERE profile_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_tool_usage_updated_at ON public.tool_usage;
CREATE TRIGGER trg_tool_usage_updated_at
  BEFORE UPDATE ON public.tool_usage
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. Tool Favorites (User bookmarked tools)
CREATE TABLE IF NOT EXISTS public.tool_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tool_id UUID NOT NULL REFERENCES public.tools(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT tool_favorites_unique_profile_tool UNIQUE (profile_id, tool_id)
);

CREATE INDEX IF NOT EXISTS idx_tool_favorites_profile_created
  ON public.tool_favorites(profile_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tool_favorites_tool_id
  ON public.tool_favorites(tool_id);

DROP TRIGGER IF EXISTS trg_tool_favorites_updated_at ON public.tool_favorites;
CREATE TRIGGER trg_tool_favorites_updated_at
  BEFORE UPDATE ON public.tool_favorites
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. Audit Logs (Security & administrative event trail; never store secrets/passwords/tokens)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id UUID,
  request_id VARCHAR(80),
  ip_address VARCHAR(64),
  user_agent VARCHAR(300),
  changes_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  status VARCHAR(20) NOT NULL DEFAULT 'success',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT audit_logs_status_check CHECK (status IN ('success', 'failure', 'denied'))
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_created
  ON public.audit_logs(actor_id, created_at DESC) WHERE actor_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity
  ON public.audit_logs(entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action_created
  ON public.audit_logs(action, created_at DESC);

DROP TRIGGER IF EXISTS trg_audit_logs_updated_at ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_updated_at
  BEFORE UPDATE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Supabase Row Level Security readiness (enable when Auth is wired in Phase 2.2+):
-- ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.plan_features ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.tool_usage ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.tool_favorites ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
