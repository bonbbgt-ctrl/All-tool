# ToolNova – Phases 1–2.4.3 Foundation, Auth, Admin CMS & Infrastructure

ToolNova is an international bilingual (**Vietnamese** & **English**) online tools platform built with **Vite + React 19 + Express (`server.ts`) + TypeScript + Tailwind CSS v4 + Zod + PostgreSQL**.

## Quick Start

```bash
npm install
cp .env.example .env      # Fill in DATABASE_URL, SESSION_SECRET, and SMTP vars
npm run dev               # Starts Express + Vite on http://localhost:3000
```

For an isolated local Docker test environment (PostgreSQL + Mailpit):

```bash
cp .env.test.example .env.test
npm run test:env:up
```

See [docs/test-environment.md](docs/test-environment.md) and [docs/production-runbook.md](docs/production-runbook.md).

## Key Scripts

```bash
npm run typecheck         # Strict TypeScript check
npm run test:unit         # Pure unit tests (catalog, routing, Zod, SEO)
npm run test:integration  # Isolated integration suites (uses TEST_DATABASE_URL when set, PGlite fallback otherwise)
npm test                  # Runs unit + integration tests
npm run build             # Production Vite build (NODE_ENV=production + route/vendor code splitting)

npm run db:migrate        # Run SQL migrations 001–005 idempotently
npm run db:seed           # Seed roles, plans, categories, tools, and settings (no default admin account)
npm run db:verify         # Verify schema, FKs, indexes, constraints, and transactions
npm run smtp:verify       # Verify SMTP connection via Mailpit or real provider
npm run admin:grant       # CLI helper to grant super_admin to a registered user (requires confirmation)
npm run db:backup         # Atomic custom-format pg_dump + SHA-256 checksum
npm run db:restore-test   # Isolated restore verification into RESTORE_TEST_DATABASE_URL only
```

## Architecture Summary (Phases 2.1–2.4.3)

- **Database & Migrations (`database/migrations/001`–`005`)**: `roles`, `profiles`, `auth_credentials`, `auth_tokens`, `user_sessions`, `categories`, `tools`, `tool_translations`, `blog_posts`, `system_settings`, `plans`, `plan_features`, `subscriptions`, `tool_usage`, `tool_favorites`, `audit_logs`, `schema_migrations`.
- **Auth, Sessions & Security (`src/modules/auth`)**: Argon2id hashing, server-side sessions in HttpOnly cookies, HMAC double-submit CSRF protection + Origin check, account lockout, refresh rotation & replay detection, strict RBAC (`user` / `admin` / `super_admin`), zero secrets in frontend/logs.
- **Standalone Admin CMS (`/thuybgt`)**: Independent layout excluded from public navigation, `/robots.txt`, and `/sitemap.xml` (`X-Robots-Tag: noindex, nofollow, noarchive`). Covers Dashboard KPIs + 14-day growth chart, User Management, Categories/Tools CRUD, Blog CMS, SEO Settings, System Settings (`super_admin` only), and redacted Audit Logs.
- **Dynamic SEO (`src/modules/seo/service.ts`)**: Live DB-backed `/robots.txt` and `/sitemap.xml` with cache invalidation on Admin mutations (excludes `is_indexable = false`, `scheduled`, `draft`, and `/thuybgt`).
- **Test Stability (`src/server/test-harness.ts`)**: All integration suites isolate `SMTP_*`/`MAIL_FROM` from shell env, run cleanly and repeatably on `TEST_DATABASE_URL` (real PostgreSQL) or PGlite fallback, and enforce strict guards refusing non-`test` DB names or `DATABASE_URL` collisions.
- **Performance**: `React.lazy` + `Suspense` route/section splitting (`AdminPage`, all 6 Admin CMS sections, `BlogPages`, `Tools*`, `AccountPages`, `AuthPages`, `StaticPages`) plus vendor splitting (`vendor-react`, `vendor-icons`, `vendor-forms`, `vendor-zod`). `npm run build` always enforces `NODE_ENV=production`.
- **Backup & Restore (`scripts/backup-db.sh`, `scripts/restore-db-test.sh`)**: Atomic dumps with SHA-256 checksums, normalized host/port/db collision checks, mandatory `--confirm-test-restore`, and optional extension DDL skipping for least-privilege roles.

## Environment Variables

See `.env.example` (production/dev template) and `.env.test.example` (local Docker test template). Never expose server secrets (`DATABASE_URL`, `SESSION_SECRET`, `SMTP_PASS`) with `VITE_` prefixes or commit real `.env` files.

## Pending Scope (Awaiting Approval for Phase 2.5)

- Live processing engines for individual tools (Image, PDF, Text, QR, Calculator, Developer, AI, Productivity).
- Payment gateway / billing integration and subscription checkout.
- Production VPS deployment and DNS/HTTPS cutover.
