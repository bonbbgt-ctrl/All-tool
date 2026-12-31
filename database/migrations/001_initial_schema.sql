-- ToolNova Phase 1 – Initial Database Schema (PostgreSQL / Supabase-ready)
-- Migration: 001_initial_schema.sql
-- Purpose: Core relational tables for RBAC, user profiles, tool catalog,
--          bilingual translations, blog content, and system settings.
-- Note: Do NOT store secrets or API keys inside system_settings.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper trigger function for updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. Roles (RBAC foundation)
CREATE TABLE IF NOT EXISTS public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT roles_code_format CHECK (code ~ '^[a-z0-9_]+$')
);

CREATE TRIGGER trg_roles_updated_at
  BEFORE UPDATE ON public.roles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Profiles (Linked to auth.users in Supabase or internal auth table)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE,
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
  email VARCHAR(255) NOT NULL UNIQUE,
  full_name VARCHAR(150) NOT NULL,
  avatar_url TEXT,
  preferred_locale VARCHAR(5) NOT NULL DEFAULT 'vi',
  preferred_theme VARCHAR(10) NOT NULL DEFAULT 'system',
  plan_tier VARCHAR(20) NOT NULL DEFAULT 'free',
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT profiles_locale_check CHECK (preferred_locale IN ('vi', 'en')),
  CONSTRAINT profiles_theme_check CHECK (preferred_theme IN ('light', 'dark', 'system')),
  CONSTRAINT profiles_plan_check CHECK (plan_tier IN ('free', 'pro', 'team')),
  CONSTRAINT profiles_status_check CHECK (status IN ('active', 'invited', 'suspended'))
);

CREATE INDEX IF NOT EXISTS idx_profiles_role_id ON public.profiles(role_id);
CREATE INDEX IF NOT EXISTS idx_profiles_plan_tier ON public.profiles(plan_tier);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles(status);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(80) NOT NULL UNIQUE,
  icon_name VARCHAR(60) NOT NULL DEFAULT 'Boxes',
  name_vi VARCHAR(120) NOT NULL,
  name_en VARCHAR(120) NOT NULL,
  description_vi TEXT NOT NULL,
  description_en TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT categories_slug_format CHECK (slug ~ '^[a-z0-9-]+$')
);

CREATE INDEX IF NOT EXISTS idx_categories_active_sort
  ON public.categories(is_active, sort_order);

CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Tools
CREATE TABLE IF NOT EXISTS public.tools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  slug VARCHAR(120) NOT NULL UNIQUE,
  icon_name VARCHAR(60) NOT NULL DEFAULT 'Wrench',
  tier VARCHAR(10) NOT NULL DEFAULT 'free',
  status VARCHAR(20) NOT NULL DEFAULT 'planned',
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  is_new BOOLEAN NOT NULL DEFAULT FALSE,
  usage_count INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT tools_slug_format CHECK (slug ~ '^[a-z0-9-]+$'),
  CONSTRAINT tools_tier_check CHECK (tier IN ('free', 'pro')),
  CONSTRAINT tools_status_check CHECK (status IN ('draft', 'planned', 'active', 'maintenance', 'archived')),
  CONSTRAINT tools_usage_non_negative CHECK (usage_count >= 0)
);

CREATE INDEX IF NOT EXISTS idx_tools_category_id ON public.tools(category_id);
CREATE INDEX IF NOT EXISTS idx_tools_tier_status ON public.tools(tier, status);
CREATE INDEX IF NOT EXISTS idx_tools_featured ON public.tools(is_featured) WHERE is_featured = TRUE;
CREATE INDEX IF NOT EXISTS idx_tools_popular ON public.tools(is_popular) WHERE is_popular = TRUE;
CREATE INDEX IF NOT EXISTS idx_tools_published_at ON public.tools(published_at DESC NULLS LAST);

CREATE TRIGGER trg_tools_updated_at
  BEFORE UPDATE ON public.tools
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. Tool Translations (Normalized bilingual / multilingual content)
CREATE TABLE IF NOT EXISTS public.tool_translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tool_id UUID NOT NULL REFERENCES public.tools(id) ON DELETE CASCADE,
  locale VARCHAR(5) NOT NULL,
  title VARCHAR(160) NOT NULL,
  short_description VARCHAR(280) NOT NULL,
  overview TEXT NOT NULL,
  meta_title VARCHAR(160),
  meta_description VARCHAR(320),
  keywords JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT tool_translations_locale_check CHECK (locale IN ('vi', 'en')),
  CONSTRAINT tool_translations_unique_tool_locale UNIQUE (tool_id, locale)
);

CREATE INDEX IF NOT EXISTS idx_tool_translations_locale
  ON public.tool_translations(locale);
CREATE INDEX IF NOT EXISTS idx_tool_translations_title
  ON public.tool_translations(locale, lower(title));

CREATE TRIGGER trg_tool_translations_updated_at
  BEFORE UPDATE ON public.tool_translations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. Blog Posts
CREATE TABLE IF NOT EXISTS public.blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  slug VARCHAR(160) NOT NULL,
  locale VARCHAR(5) NOT NULL,
  title VARCHAR(200) NOT NULL,
  excerpt VARCHAR(360) NOT NULL,
  content_markdown TEXT NOT NULL,
  cover_image_url TEXT,
  reading_time_minutes SMALLINT NOT NULL DEFAULT 4,
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
  published_at TIMESTAMPTZ,
  meta_title VARCHAR(160),
  meta_description VARCHAR(320),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT blog_posts_slug_format CHECK (slug ~ '^[a-z0-9-]+$'),
  CONSTRAINT blog_posts_locale_check CHECK (locale IN ('vi', 'en')),
  CONSTRAINT blog_posts_status_check CHECK (status IN ('draft', 'published', 'archived')),
  CONSTRAINT blog_posts_reading_time_check CHECK (reading_time_minutes > 0),
  CONSTRAINT blog_posts_unique_slug_locale UNIQUE (slug, locale)
);

CREATE INDEX IF NOT EXISTS idx_blog_posts_locale_status_published
  ON public.blog_posts(locale, status, published_at DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_blog_posts_author_id ON public.blog_posts(author_id);

CREATE TRIGGER trg_blog_posts_updated_at
  BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. System Settings (Non-secret application configuration only)
CREATE TABLE IF NOT EXISTS public.system_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key VARCHAR(120) NOT NULL UNIQUE,
  setting_group VARCHAR(60) NOT NULL DEFAULT 'general',
  setting_value JSONB NOT NULL DEFAULT '{}'::jsonb,
  description TEXT,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT system_settings_key_format CHECK (setting_key ~ '^[a-z0-9._-]+$')
);

CREATE INDEX IF NOT EXISTS idx_system_settings_group
  ON public.system_settings(setting_group);
CREATE INDEX IF NOT EXISTS idx_system_settings_public
  ON public.system_settings(is_public) WHERE is_public = TRUE;

CREATE TRIGGER trg_system_settings_updated_at
  BEFORE UPDATE ON public.system_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Row Level Security (Supabase readiness)
-- Uncomment and tailor policies once Supabase Auth is provisioned in Phase 2:
-- ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.tools ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.tool_translations ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
