import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, beforeEach, describe, it } from 'node:test';
import cookieParser from 'cookie-parser';
import express from 'express';
import { type DatabaseAdapter, setDatabaseAdapter } from '../../database/client';
import { createApiV1Router } from '../modules';
import { createOneTimeToken, updateUserRoleByAdmin } from '../modules/auth/repository';
import { generateOpaqueToken, hashOpaqueToken } from '../modules/shared/crypto';
import { loadServerEnv } from '../modules/shared/env';
import { apiErrorHandler, createCorsMiddleware } from '../modules/shared/middleware';
import { resetAllRateLimiters } from '../modules/shared/rateLimit';
import {
  closeHttpServer,
  CookieJar,
  fetchWithJar,
  isolateTestEnv,
  openCleanTestDatabase,
  type TestDatabaseHandle,
} from './test-harness';

describe('Phase 2.2 Authentication, Sessions, CSRF & RBAC integration', () => {
  let dbHandle: TestDatabaseHandle;
  let adapter: DatabaseAdapter;
  let server: http.Server;
  let baseUrl: string;
  let envHandle: ReturnType<typeof isolateTestEnv>;
  let originalLiveDbUrl: string | undefined;

  before(async () => {
    originalLiveDbUrl = process.env.DATABASE_URL;
    envHandle = isolateTestEnv({
      CORS_ORIGINS: 'http://localhost:3000',
    });
    const app = express();
    const env = loadServerEnv();
    app.use(cookieParser());
    app.use(express.json());
    app.use('/api/v1', createCorsMiddleware(env), createApiV1Router());
    app.use(apiErrorHandler);

    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  beforeEach(() => {
    resetAllRateLimiters();
  });

  after(async () => {
    if (dbHandle) {
      await dbHandle.close();
    } else {
      setDatabaseAdapter(null);
    }
    envHandle.restore();
    await closeHttpServer(server);
  });

  it('returns 503 DATABASE_NOT_CONFIGURED honestly when DATABASE_URL is absent', async () => {
    delete process.env.DATABASE_URL;
    setDatabaseAdapter(null);
    const jar = new CookieJar();

    const sess = await fetchWithJar(baseUrl, jar, '/api/v1/auth/session');
    assert.equal(sess.status, 200);
    const sessData = sess.json.data as {
      authenticated: boolean;
      databaseConfigured: boolean;
      csrfToken: string;
    };
    assert.equal(sessData.authenticated, false);
    assert.equal(sessData.databaseConfigured, false);
    assert.ok(sessData.csrfToken);

    const loginRes = await fetchWithJar(baseUrl, jar, '/api/v1/auth/login', {
      method: 'POST',
      csrfToken: sessData.csrfToken,
      body: { email: 'user@example.com', password: 'Password123!' },
    });
    assert.equal(loginRes.status, 503);
    assert.equal((loginRes.json.error as { code: string }).code, 'DATABASE_NOT_CONFIGURED');

    const adminRes = await fetchWithJar(baseUrl, jar, '/api/v1/admin/overview');
    assert.equal(adminRes.status, 503);
    assert.equal((adminRes.json.error as { code: string }).code, 'DATABASE_NOT_CONFIGURED');
  });

  it('runs full auth lifecycle, CSRF, lockout, refresh reuse detection, and RBAC on isolated test DB', async () => {
    dbHandle = await openCleanTestDatabase({
      suiteName: 'auth.integration',
      testDatabaseUrl: envHandle.testDatabaseUrl,
      liveDatabaseUrl: originalLiveDbUrl,
      migrate: true,
      seed: true,
    });
    adapter = dbHandle.adapter;

    // Confirm zero default admin accounts were seeded
    const initialCount = await adapter.query<{ cnt: number }>(
      'SELECT COUNT(*)::int AS cnt FROM public.profiles',
    );
    assert.equal(Number(initialCount.rows[0].cnt), 0);

    const jar = new CookieJar();
    const sess0 = await fetchWithJar(baseUrl, jar, '/api/v1/auth/session');
    assert.equal(sess0.status, 200);
    const csrf0 = (sess0.json.data as { csrfToken: string }).csrfToken;

    // 1. CSRF missing / mismatch rejected with 403
    const missingCsrf = await fetchWithJar(baseUrl, jar, '/api/v1/auth/register', {
      method: 'POST',
      csrfToken: null,
      body: {
        fullName: 'Alice',
        email: 'alice@toolnova.test',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        acceptTerms: true,
      },
    });
    assert.equal(missingCsrf.status, 403);
    assert.equal((missingCsrf.json.error as { code: string }).code, 'CSRF_TOKEN_MISSING');

    const badCsrf = await fetchWithJar(baseUrl, jar, '/api/v1/auth/register', {
      method: 'POST',
      csrfToken: 'forged.token',
      body: {
        fullName: 'Alice',
        email: 'alice@toolnova.test',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        acceptTerms: true,
      },
    });
    assert.equal(badCsrf.status, 403);
    assert.equal((badCsrf.json.error as { code: string }).code, 'CSRF_TOKEN_INVALID');

    // 2. Unauthorized protected APIs return 401
    const unauthMe = await fetchWithJar(baseUrl, jar, '/api/v1/users/me');
    assert.equal(unauthMe.status, 401);
    const unauthAdmin = await fetchWithJar(baseUrl, jar, '/api/v1/admin/overview');
    assert.equal(unauthAdmin.status, 401);

    // 3. Register new user -> Argon2id hash stored separately, never leaked in JSON
    const reg = await fetchWithJar(baseUrl, jar, '/api/v1/auth/register', {
      method: 'POST',
      csrfToken: csrf0,
      body: {
        fullName: 'Alice Nguyen',
        email: 'alice@toolnova.test',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        acceptTerms: true,
      },
    });
    assert.equal(reg.status, 201);
    assert.ok(!JSON.stringify(reg.json).includes('argon2'));
    assert.ok(!JSON.stringify(reg.json).includes('passwordHash'));
    const regData = reg.json.data as {
      user: { id: string; email: string; role: string; emailVerified: boolean };
      emailVerificationSent: boolean;
      emailConfigured: boolean;
    };
    assert.equal(regData.user.role, 'user');
    assert.equal(regData.user.emailVerified, false);
    assert.equal(regData.emailConfigured, false);
    assert.equal(regData.emailVerificationSent, false);

    // Verify Argon2id hash in isolated table
    const credRow = await adapter.query<{ password_hash: string }>(
      'SELECT password_hash FROM public.auth_credentials WHERE profile_id = $1',
      [regData.user.id],
    );
    assert.ok(credRow.rows[0].password_hash.startsWith('$argon2id$'));

    // 4. Duplicate email rejected with 409
    const dupReg = await fetchWithJar(baseUrl, jar, '/api/v1/auth/register', {
      method: 'POST',
      csrfToken: csrf0,
      body: {
        fullName: 'Alice Clone',
        email: 'ALICE@toolnova.test',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        acceptTerms: true,
      },
    });
    assert.equal(dupReg.status, 409);
    assert.equal((dupReg.json.error as { code: string }).code, 'EMAIL_ALREADY_EXISTS');

    // 5. Account lockout after 5 wrong password attempts
    for (let i = 0; i < 5; i += 1) {
      const fail = await fetchWithJar(baseUrl, jar, '/api/v1/auth/login', {
        method: 'POST',
        csrfToken: csrf0,
        body: { email: 'alice@toolnova.test', password: 'WrongPassword1!' },
      });
      assert.equal(fail.status, 401);
      assert.equal((fail.json.error as { code: string }).code, 'INVALID_CREDENTIALS');
    }
    const locked = await fetchWithJar(baseUrl, jar, '/api/v1/auth/login', {
      method: 'POST',
      csrfToken: csrf0,
      body: { email: 'alice@toolnova.test', password: 'Password123!' },
    });
    assert.equal(locked.status, 423);
    assert.equal((locked.json.error as { code: string }).code, 'ACCOUNT_LOCKED');

    // Clear lock directly in PG for remaining lifecycle tests & verify login succeeds
    await adapter.query(
      'UPDATE public.profiles SET failed_login_attempts = 0, locked_until = NULL WHERE id = $1',
      [regData.user.id],
    );
    resetAllRateLimiters();

    const loginRes = await fetchWithJar(baseUrl, jar, '/api/v1/auth/login', {
      method: 'POST',
      csrfToken: csrf0,
      body: { email: 'alice@toolnova.test', password: 'Password123!', rememberMe: true },
    });
    assert.equal(loginRes.status, 200);
    const csrf1 = (loginRes.json.data as { csrfToken: string }).csrfToken;
    assert.notEqual(csrf1, csrf0, 'CSRF token should rotate on login');
    assert.ok(jar.get('tn_session'));
    assert.ok(jar.get('tn_refresh'));

    // Check HttpOnly on session cookie
    const setCookies = loginRes.headers.getSetCookie();
    assert.ok(setCookies.some((c) => c.startsWith('tn_session=') && /HttpOnly/i.test(c)));
    assert.ok(setCookies.some((c) => c.startsWith('tn_refresh=') && /HttpOnly/i.test(c)));

    // 6. Self profile update ignores attempts to escalate role
    const patchProfile = await fetchWithJar(baseUrl, jar, '/api/v1/users/me/profile', {
      method: 'PATCH',
      csrfToken: csrf1,
      body: {
        fullName: 'Alice Updated',
        preferredLocale: 'en',
        preferredTheme: 'dark',
        role: 'super_admin',
      },
    });
    assert.equal(patchProfile.status, 200);
    const updatedUser = (patchProfile.json.data as { user: { fullName: string; role: string } }).user;
    assert.equal(updatedUser.fullName, 'Alice Updated');
    assert.equal(updatedUser.role, 'user', 'Users must never escalate their own role');

    // 7. Reserved avatar endpoint returns 501 honestly
    const avatarRes = await fetchWithJar(baseUrl, jar, '/api/v1/users/me/avatar', {
      method: 'POST',
      csrfToken: csrf1,
    });
    assert.equal(avatarRes.status, 501);
    assert.equal(
      (avatarRes.json.error as { code: string }).code,
      'AVATAR_UPLOAD_NOT_IMPLEMENTED',
    );

    // 8. Email verification with one-time hashed token
    const rawVerifyToken = generateOpaqueToken(32);
    await createOneTimeToken({
      profileId: regData.user.id,
      tokenType: 'email_verification',
      tokenHash: hashOpaqueToken(rawVerifyToken),
      expiresAt: new Date(Date.now() + 60_000),
    });
    const verifyRes = await fetchWithJar(baseUrl, jar, '/api/v1/auth/verify-email', {
      method: 'POST',
      csrfToken: csrf1,
      body: { token: rawVerifyToken },
    });
    assert.equal(verifyRes.status, 200);
    assert.equal((verifyRes.json.data as { verified: boolean }).verified, true);
    // Replay fails
    const verifyReplay = await fetchWithJar(baseUrl, jar, '/api/v1/auth/verify-email', {
      method: 'POST',
      csrfToken: csrf1,
      body: { token: rawVerifyToken },
    });
    assert.equal(verifyReplay.status, 400);

    // 9. Refresh rotation + replay detection revoking session family
    const staleJar = jar.clone();
    const refresh1 = await fetchWithJar(baseUrl, jar, '/api/v1/auth/refresh', {
      method: 'POST',
      csrfToken: csrf1,
    });
    assert.equal(refresh1.status, 200);

    // Replaying the old refresh token revokes the entire family
    const replayRefresh = await fetchWithJar(baseUrl, staleJar, '/api/v1/auth/refresh', {
      method: 'POST',
      csrfToken: csrf1,
    });
    assert.equal(replayRefresh.status, 401);
    assert.equal((replayRefresh.json.error as { code: string }).code, 'SESSION_REVOKED');

    // Current session in the compromised family is now rejected too
    const meAfterRevoke = await fetchWithJar(baseUrl, jar, '/api/v1/users/me');
    assert.equal(meAfterRevoke.status, 401);

    // 10. Forgot & reset password revokes active sessions
    const rawResetToken = generateOpaqueToken(32);
    await createOneTimeToken({
      profileId: regData.user.id,
      tokenType: 'password_reset',
      tokenHash: hashOpaqueToken(rawResetToken),
      expiresAt: new Date(Date.now() + 60_000),
    });
    const forgotRes = await fetchWithJar(baseUrl, jar, '/api/v1/auth/forgot-password', {
      method: 'POST',
      csrfToken: csrf1,
      body: { email: 'nonexistent@toolnova.test' },
    });
    assert.equal(forgotRes.status, 200);
    assert.equal((forgotRes.json.data as { accepted: boolean }).accepted, true);

    const resetRes = await fetchWithJar(baseUrl, jar, '/api/v1/auth/reset-password', {
      method: 'POST',
      csrfToken: csrf1,
      body: {
        token: rawResetToken,
        newPassword: 'NewStrongPassword9!',
        confirmPassword: 'NewStrongPassword9!',
      },
    });
    assert.equal(resetRes.status, 200);

    // Login with new password succeeds across two independent sessions
    const jarA = new CookieJar();
    const jarB = new CookieJar();
    const sessA = await fetchWithJar(baseUrl, jarA, '/api/v1/auth/session');
    const sessB = await fetchWithJar(baseUrl, jarB, '/api/v1/auth/session');
    const loginA = await fetchWithJar(baseUrl, jarA, '/api/v1/auth/login', {
      method: 'POST',
      csrfToken: (sessA.json.data as { csrfToken: string }).csrfToken,
      body: { email: 'alice@toolnova.test', password: 'NewStrongPassword9!' },
    });
    const loginB = await fetchWithJar(baseUrl, jarB, '/api/v1/auth/login', {
      method: 'POST',
      csrfToken: (sessB.json.data as { csrfToken: string }).csrfToken,
      body: { email: 'alice@toolnova.test', password: 'NewStrongPassword9!' },
    });
    assert.equal(loginA.status, 200);
    assert.equal(loginB.status, 200);
    const csrfA = (loginA.json.data as { csrfToken: string }).csrfToken;

    // 11. Change password keeps current session A valid and revokes session B
    const chPw = await fetchWithJar(baseUrl, jarA, '/api/v1/auth/change-password', {
      method: 'POST',
      csrfToken: csrfA,
      body: {
        currentPassword: 'NewStrongPassword9!',
        newPassword: 'EvenNewerPassword8!',
        confirmPassword: 'EvenNewerPassword8!',
      },
    });
    assert.equal(chPw.status, 200);
    assert.equal((await fetchWithJar(baseUrl, jarA, '/api/v1/users/me')).status, 200);
    assert.equal((await fetchWithJar(baseUrl, jarB, '/api/v1/users/me')).status, 401);

    // 12. RBAC: user -> admin forbidden (403); admin -> settings/role-update forbidden (403); super_admin -> allowed (200)
    const userAdminRes = await fetchWithJar(baseUrl, jarA, '/api/v1/admin/overview');
    assert.equal(userAdminRes.status, 403);

    await updateUserRoleByAdmin(regData.user.id, 'admin');
    assert.equal((await fetchWithJar(baseUrl, jarA, '/api/v1/admin/overview')).status, 200);
    assert.equal((await fetchWithJar(baseUrl, jarA, '/api/v1/admin/users')).status, 200);
    assert.equal((await fetchWithJar(baseUrl, jarA, '/api/v1/admin/settings')).status, 403);
    const adminEscalate = await fetchWithJar(
      baseUrl,
      jarA,
      `/api/v1/admin/users/${regData.user.id}/role`,
      {
        method: 'PATCH',
        csrfToken: csrfA,
        body: { role: 'super_admin' },
      },
    );
    assert.equal(adminEscalate.status, 403);

    await updateUserRoleByAdmin(regData.user.id, 'super_admin');
    assert.equal((await fetchWithJar(baseUrl, jarA, '/api/v1/admin/settings')).status, 200);

    // Self-demote prevented for super_admin
    const selfDemote = await fetchWithJar(
      baseUrl,
      jarA,
      `/api/v1/admin/users/${regData.user.id}/role`,
      {
        method: 'PATCH',
        csrfToken: csrfA,
        body: { role: 'user' },
      },
    );
    assert.equal(selfDemote.status, 400);
    assert.equal((selfDemote.json.error as { code: string }).code, 'CANNOT_DEMOTE_SELF');

    // 13. Security summary never exposes hashes or raw tokens
    const securityRes = await fetchWithJar(baseUrl, jarA, '/api/v1/users/me/security');
    assert.equal(securityRes.status, 200);
    assert.ok(!JSON.stringify(securityRes.json).includes('password_hash'));
    assert.ok(!JSON.stringify(securityRes.json).includes('access_token_hash'));

    // 14. Logout revokes session server-side
    const logoutRes = await fetchWithJar(baseUrl, jarA, '/api/v1/auth/logout', {
      method: 'POST',
      csrfToken: csrfA,
    });
    assert.equal(logoutRes.status, 200);
    assert.equal((await fetchWithJar(baseUrl, jarA, '/api/v1/users/me')).status, 401);

    // 15. Rate limiting triggers 429 on repeated register attempts
    resetAllRateLimiters();
    let hit429 = false;
    for (let i = 0; i < 7; i += 1) {
      const r = await fetchWithJar(baseUrl, jarA, '/api/v1/auth/register', {
        method: 'POST',
        csrfToken: csrfA,
        body: {
          fullName: 'Spammer',
          email: `spam-${i}@toolnova.test`,
          password: 'Password123!',
          confirmPassword: 'Password123!',
          acceptTerms: true,
        },
      });
      if (r.status === 429) {
        hit429 = true;
        break;
      }
    }
    assert.equal(hit429, true, 'Register endpoint must rate limit excessive requests with 429');
  });
});
