-- ToolNova Phase 2.2 – Authentication, Sessions, Email Tokens & Security Audit
-- Migration: 004_auth_and_sessions.sql
-- Purpose: Add Argon2id credentials storage (separated from profiles), server-side
--          opaque sessions with refresh rotation, email verification / password reset
--          tokens, and security fields on public.profiles.
-- Safety:  Additive & idempotent only. Reuses roles, profiles, subscriptions, audit_logs.
--          Does NOT drop tables, reset data, or seed default admin accounts/passwords.

-- 1. Extend existing public.profiles with authentication & security metadata
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS failed_login_attempts INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'profiles_failed_login_non_negative'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_failed_login_non_negative CHECK (failed_login_attempts >= 0);
  END IF;
END $$;

-- 2. Auth Credentials (isolated from profiles so profile queries never read password hashes)
CREATE TABLE IF NOT EXISTS public.auth_credentials (
  profile_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  password_hash TEXT NOT NULL,
  algorithm VARCHAR(32) NOT NULL DEFAULT 'argon2id',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT auth_credentials_algorithm_check CHECK (algorithm IN ('argon2id'))
);

DROP TRIGGER IF EXISTS trg_auth_credentials_updated_at ON public.auth_credentials;
CREATE TRIGGER trg_auth_credentials_updated_at
  BEFORE UPDATE ON public.auth_credentials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Server-side Sessions (only SHA-256 hashes of CSPRNG tokens are stored)
CREATE TABLE IF NOT EXISTS public.user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  family_id UUID NOT NULL,
  access_token_hash CHAR(64) NOT NULL UNIQUE,
  refresh_token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  refresh_expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  replaced_by_id UUID REFERENCES public.user_sessions(id) ON DELETE SET NULL,
  ip_address VARCHAR(64),
  user_agent VARCHAR(300),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_profile_active
  ON public.user_sessions(profile_id, expires_at DESC)
  WHERE revoked_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_user_sessions_family_id
  ON public.user_sessions(family_id);

CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at
  ON public.user_sessions(expires_at);

DROP TRIGGER IF EXISTS trg_user_sessions_updated_at ON public.user_sessions;
CREATE TRIGGER trg_user_sessions_updated_at
  BEFORE UPDATE ON public.user_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. One-time Email Verification & Password Reset Tokens (SHA-256 hashed at rest)
CREATE TABLE IF NOT EXISTS public.auth_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token_type VARCHAR(32) NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT auth_tokens_type_check CHECK (token_type IN ('email_verification', 'password_reset'))
);

CREATE INDEX IF NOT EXISTS idx_auth_tokens_profile_type_active
  ON public.auth_tokens(profile_id, token_type, expires_at DESC)
  WHERE used_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_auth_tokens_expires_at
  ON public.auth_tokens(expires_at);

-- Supabase RLS readiness (enable policies when migrating behind Supabase PostgREST):
-- ALTER TABLE public.auth_credentials ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.auth_tokens ENABLE ROW LEVEL SECURITY;
