-- ToolNova Phase 2.3 – Admin CMS & User Management Extensions
-- Migration: 005_admin_cms_extensions.sql
-- Purpose: Safely extend existing tools and blog_posts tables for Free/Pro usage limits,
--          scheduled blog publishing, and per-article SEO metadata.
-- Safety:  Additive & idempotent only. Does NOT drop tables or delete existing data.

-- 1. Extend tools with configurable Free / Pro daily usage limits
ALTER TABLE public.tools
  ADD COLUMN IF NOT EXISTS free_daily_limit INTEGER,
  ADD COLUMN IF NOT EXISTS pro_daily_limit INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'tools_free_daily_limit_non_negative'
      AND conrelid = 'public.tools'::regclass
  ) THEN
    ALTER TABLE public.tools
      ADD CONSTRAINT tools_free_daily_limit_non_negative
      CHECK (free_daily_limit IS NULL OR free_daily_limit >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'tools_pro_daily_limit_non_negative'
      AND conrelid = 'public.tools'::regclass
  ) THEN
    ALTER TABLE public.tools
      ADD CONSTRAINT tools_pro_daily_limit_non_negative
      CHECK (pro_daily_limit IS NULL OR pro_daily_limit >= 0);
  END IF;
END $$;

-- 2. Extend blog_posts with scheduled publishing and SEO metadata
ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS canonical_url TEXT,
  ADD COLUMN IF NOT EXISTS og_image_url TEXT,
  ADD COLUMN IF NOT EXISTS is_indexable BOOLEAN NOT NULL DEFAULT TRUE;

-- Safely update blog_posts_status_check to allow 'scheduled'
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'blog_posts_status_check'
      AND conrelid = 'public.blog_posts'::regclass
  ) THEN
    ALTER TABLE public.blog_posts DROP CONSTRAINT blog_posts_status_check;
  END IF;

  ALTER TABLE public.blog_posts
    ADD CONSTRAINT blog_posts_status_check
    CHECK (status IN ('draft', 'scheduled', 'published', 'archived'));
END $$;

CREATE INDEX IF NOT EXISTS idx_blog_posts_scheduled
  ON public.blog_posts(scheduled_at)
  WHERE status = 'scheduled' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_desc
  ON public.audit_logs(created_at DESC);
