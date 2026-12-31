import 'dotenv/config';
import path from 'path';
import readline from 'readline/promises';
import { fileURLToPath } from 'url';
import {
  closeDatabasePool,
  isDatabaseConfigured,
  withTransaction,
} from '../database/client';
import { writeAuditLog } from '../src/modules/analytics/repository';
import { AppError } from '../src/modules/shared/errors';

export interface GrantSuperAdminResult {
  userId: string;
  email: string;
  previousRole: string;
  newRole: 'super_admin';
  alreadySuperAdmin: boolean;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Safely promotes an existing, active, non-deleted user account to `super_admin`.
 * Never creates accounts, never sets default passwords, and records an audit trail.
 */
export async function grantSuperAdminRoleByEmail(
  rawEmail: string,
  options: { source?: string; actorNote?: string } = {},
): Promise<GrantSuperAdminResult> {
  const email = rawEmail.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) {
    throw new AppError(400, 'INVALID_EMAIL', 'Please provide a valid email address.');
  }

  if (!isDatabaseConfigured()) {
    throw new AppError(
      503,
      'DATABASE_NOT_CONFIGURED',
      'DATABASE_URL is not configured. Cannot promote super_admin.',
    );
  }

  const result = await withTransaction(async (tx) => {
    const userRes = await tx.query<{
      id: string;
      email: string;
      status: string;
      role_code: string;
    }>(
      `SELECT p.id, p.email, p.status, r.code AS role_code
       FROM public.profiles p
       INNER JOIN public.roles r ON r.id = p.role_id
       WHERE LOWER(p.email) = $1 AND p.deleted_at IS NULL
       FOR UPDATE`,
      [email],
    );
    const user = userRes.rows[0];
    if (!user) {
      throw new AppError(
        404,
        'USER_NOT_FOUND',
        'No registered account found with that email. Register the account first.',
      );
    }
    if (user.status !== 'active') {
      throw new AppError(
        409,
        'USER_NOT_ACTIVE',
        `Account status must be "active" before granting super_admin (current: ${user.status}).`,
      );
    }

    if (user.role_code === 'super_admin') {
      return {
        userId: user.id,
        email: user.email,
        previousRole: user.role_code,
        newRole: 'super_admin' as const,
        alreadySuperAdmin: true,
      };
    }

    const roleRes = await tx.query<{ id: string }>(
      "SELECT id FROM public.roles WHERE code = 'super_admin' AND deleted_at IS NULL LIMIT 1",
    );
    const superAdminRole = roleRes.rows[0];
    if (!superAdminRole) {
      throw new AppError(
        500,
        'ROLE_NOT_FOUND',
        'The super_admin role is missing. Run migrations and seed first.',
      );
    }

    await tx.query('UPDATE public.profiles SET role_id = $2 WHERE id = $1', [
      user.id,
      superAdminRole.id,
    ]);

    return {
      userId: user.id,
      email: user.email,
      previousRole: user.role_code,
      newRole: 'super_admin' as const,
      alreadySuperAdmin: false,
    };
  });

  if (!result.alreadySuperAdmin) {
    await writeAuditLog({
      actorId: result.userId,
      action: 'cli.super_admin_granted',
      entityType: 'profiles',
      entityId: result.userId,
      status: 'success',
      changesJson: {
        previousRole: result.previousRole,
        newRole: result.newRole,
        source: options.source ?? 'cli',
        note: options.actorNote ?? 'Explicit operator confirmation via CLI',
      },
    });
  }

  return result;
}

function parseArg(flag: string): string | undefined {
  const prefix = `${flag}=`;
  const inline = process.argv.find((arg) => arg.startsWith(prefix));
  if (inline) {
    return inline.slice(prefix.length).trim();
  }
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1].trim();
  }
  return undefined;
}

async function runCli(): Promise<void> {
  const email = parseArg('--email');
  const skipPrompt = process.argv.includes('--confirm');

  if (!email) {
    console.error(
      JSON.stringify({
        level: 'error',
        message: 'missing_email_argument',
        usage: 'npm run admin:grant -- --email=admin@example.com',
      }),
    );
    process.exitCode = 1;
    return;
  }

  if (!isDatabaseConfigured()) {
    console.error(
      JSON.stringify({
        level: 'error',
        message: 'database_not_configured',
        detail: 'Set DATABASE_URL before running the super_admin promotion CLI.',
      }),
    );
    process.exitCode = 1;
    return;
  }

  if (!skipPrompt) {
    if (!process.stdin.isTTY) {
      console.error(
        JSON.stringify({
          level: 'error',
          message: 'confirmation_required',
          detail: 'Run interactively to confirm or pass --confirm explicitly.',
        }),
      );
      process.exitCode = 1;
      return;
    }

    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
      const answer = await rl.question(
        `Grant super_admin role to "${email}"? Type the exact email and YES (e.g. "${email} YES"): `,
      );
      if (answer.trim() !== `${email.trim()} YES`) {
        console.log(JSON.stringify({ level: 'info', message: 'super_admin_grant_cancelled' }));
        return;
      }
    } finally {
      rl.close();
    }
  }

  try {
    const res = await grantSuperAdminRoleByEmail(email, { source: 'cli_manual' });
    console.log(
      JSON.stringify(
        {
          level: 'info',
          message: res.alreadySuperAdmin
            ? 'super_admin_already_assigned'
            : 'super_admin_granted',
          userId: res.userId,
          previousRole: res.previousRole,
          newRole: res.newRole,
        },
        null,
        2,
      ),
    );
  } catch (err) {
    const appErr = err instanceof AppError ? err : null;
    console.error(
      JSON.stringify({
        level: 'error',
        message: 'super_admin_grant_failed',
        code: appErr?.code ?? 'UNKNOWN_ERROR',
        detail: appErr?.message ?? 'Failed to grant super_admin role.',
      }),
    );
    process.exitCode = 1;
  } finally {
    await closeDatabasePool();
  }
}

const __filename = fileURLToPath(import.meta.url);
const isDirectCli =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectCli) {
  void runCli();
}
