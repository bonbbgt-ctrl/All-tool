import crypto from 'node:crypto';
import type { AuthUser, Locale } from '../../types';
import { writeAuditLog } from '../analytics/repository';
import { getAuthCookieTtls } from '../shared/cookies';
import {
  generateOpaqueToken,
  hashOpaqueToken,
  hashPasswordArgon2id,
  verifyDummyPassword,
  verifyPasswordArgon2id,
} from '../shared/crypto';
import { loadServerEnv } from '../shared/env';
import { AppError, BadRequestError, ConflictError } from '../shared/errors';
import {
  sendPasswordChangedEmail,
  sendPasswordResetEmail,
  sendVerificationEmail,
  type EmailSendResult,
} from '../shared/mail';
import {
  createOneTimeToken,
  createUserAccount,
  createUserSession,
  findActiveOneTimeToken,
  findAuthCredentialsByEmail,
  findAuthCredentialsById,
  findProfileByIdWithSubscription,
  findSessionByRefreshTokenHash,
  markEmailVerifiedByToken,
  recordFailedLoginAttempt,
  resetFailedLoginAndTouchLastLogin,
  resetPasswordByToken,
  revokeSessionById,
  revokeSessionFamily,
  rotateUserSession,
  updatePasswordAndRevokeOtherSessions,
} from './repository';

const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;

export interface RequestMeta {
  requestId?: string;
  ipAddress: string;
  userAgent: string;
}

export interface IssuedSessionTokens {
  accessToken: string;
  refreshToken: string;
  accessMaxAgeMs: number;
  refreshMaxAgeMs: number;
}

async function safeAudit(input: Parameters<typeof writeAuditLog>[0]): Promise<void> {
  try {
    await writeAuditLog(input);
  } catch {
    // Audit logging failures should never crash auth responses.
  }
}

export async function registerUser(
  input: {
    fullName: string;
    email: string;
    password: string;
    preferredLocale?: Locale;
  },
  meta: RequestMeta,
): Promise<{
  user: AuthUser;
  emailVerification: EmailSendResult;
}> {
  const email = input.email.trim().toLowerCase();
  const locale: Locale = input.preferredLocale === 'en' ? 'en' : 'vi';

  const existing = await findAuthCredentialsByEmail(email);
  if (existing) {
    throw new ConflictError('EMAIL_ALREADY_EXISTS', 'An account with this email already exists.');
  }

  const passwordHash = await hashPasswordArgon2id(input.password);
  const account = await createUserAccount({
    email,
    fullName: input.fullName.trim(),
    passwordHash,
    preferredLocale: locale,
  });

  // Create one-time email verification token (SHA-256 hashed at rest).
  const rawVerifyToken = generateOpaqueToken(32);
  await createOneTimeToken({
    profileId: account.id,
    tokenType: 'email_verification',
    tokenHash: hashOpaqueToken(rawVerifyToken),
    expiresAt: new Date(Date.now() + EMAIL_VERIFY_TTL_MS),
  });

  const env = loadServerEnv();
  const verifyUrl = `${env.appUrl}/${locale}/verify-email?token=${encodeURIComponent(rawVerifyToken)}`;
  const emailVerification = await sendVerificationEmail({
    to: account.email,
    fullName: account.fullName,
    locale,
    verifyUrl,
  });

  await safeAudit({
    actorId: account.id,
    action: 'auth.registered',
    entityType: 'profiles',
    entityId: account.id,
    requestId: meta.requestId,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
    status: 'success',
    changesJson: { emailSent: emailVerification.sent },
  });

  const user = (await findProfileByIdWithSubscription(account.id))!;
  return { user, emailVerification };
}

export async function loginUser(
  input: {
    email: string;
    password: string;
    rememberMe?: boolean;
  },
  meta: RequestMeta,
): Promise<{
  user: AuthUser;
  tokens: IssuedSessionTokens;
}> {
  const email = input.email.trim().toLowerCase();
  const found = await findAuthCredentialsByEmail(email);

  if (!found) {
    // Run dummy Argon2id check so timing stays consistent on unknown emails.
    await verifyDummyPassword(input.password);
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const { account, passwordHash } = found;

  if (account.status === 'suspended') {
    await safeAudit({
      actorId: account.id,
      action: 'auth.login_blocked_suspended',
      entityType: 'profiles',
      entityId: account.id,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      status: 'denied',
    });
    throw new AppError(403, 'ACCOUNT_SUSPENDED', 'This account has been suspended.');
  }

  if (account.lockedUntil && new Date(account.lockedUntil).getTime() > Date.now()) {
    await safeAudit({
      actorId: account.id,
      action: 'auth.login_blocked_locked',
      entityType: 'profiles',
      entityId: account.id,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      status: 'denied',
    });
    throw new AppError(
      423,
      'ACCOUNT_LOCKED',
      'Too many failed sign-in attempts. Please wait 15 minutes or reset your password.',
    );
  }

  const passwordValid = await verifyPasswordArgon2id(passwordHash, input.password);
  if (!passwordValid) {
    await recordFailedLoginAttempt(account.id, 5, 15);
    await safeAudit({
      actorId: account.id,
      action: 'auth.login_failed',
      entityType: 'profiles',
      entityId: account.id,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      status: 'failure',
    });
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  await resetFailedLoginAndTouchLastLogin(account.id);

  const ttls = getAuthCookieTtls();
  const refreshMaxAgeMs = input.rememberMe ? ttls.refreshTtlMs : Math.min(ttls.refreshTtlMs, 24 * 60 * 60 * 1000);
  const accessToken = generateOpaqueToken(32);
  const refreshToken = generateOpaqueToken(48);
  const familyId = crypto.randomUUID();

  await createUserSession({
    profileId: account.id,
    familyId,
    accessTokenHash: hashOpaqueToken(accessToken),
    refreshTokenHash: hashOpaqueToken(refreshToken),
    expiresAt: new Date(Date.now() + ttls.accessTtlMs),
    refreshExpiresAt: new Date(Date.now() + refreshMaxAgeMs),
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  await safeAudit({
    actorId: account.id,
    action: 'auth.login_succeeded',
    entityType: 'profiles',
    entityId: account.id,
    requestId: meta.requestId,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
    status: 'success',
  });

  const user = (await findProfileByIdWithSubscription(account.id))!;
  return {
    user,
    tokens: {
      accessToken,
      refreshToken,
      accessMaxAgeMs: ttls.accessTtlMs,
      refreshMaxAgeMs,
    },
  };
}

export async function refreshSession(
  rawRefreshToken: string,
  meta: RequestMeta,
): Promise<{
  user: AuthUser;
  tokens: IssuedSessionTokens;
}> {
  const tokenHash = hashOpaqueToken(rawRefreshToken);
  const existing = await findSessionByRefreshTokenHash(tokenHash);

  if (!existing) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh session is invalid or expired.');
  }

  // Reuse detection: if an already-rotated/revoked refresh token is replayed, revoke the entire session family.
  if (existing.revokedAt) {
    await revokeSessionFamily(existing.familyId);
    await safeAudit({
      actorId: existing.profileId,
      action: 'auth.refresh_reuse_detected',
      entityType: 'user_sessions',
      entityId: existing.sessionId,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      status: 'denied',
    });
    throw new AppError(401, 'SESSION_REVOKED', 'Session has been revoked for security.');
  }

  if (existing.status === 'suspended' || new Date(existing.refreshExpiresAt).getTime() <= Date.now()) {
    await revokeSessionById(existing.sessionId);
    throw new AppError(401, 'SESSION_EXPIRED', 'Your session has expired. Please sign in again.');
  }

  const ttls = getAuthCookieTtls();
  const remainingRefreshMs = Math.max(
    ttls.accessTtlMs,
    new Date(existing.refreshExpiresAt).getTime() - Date.now(),
  );
  const newAccessToken = generateOpaqueToken(32);
  const newRefreshToken = generateOpaqueToken(48);

  await rotateUserSession({
    oldSessionId: existing.sessionId,
    profileId: existing.profileId,
    familyId: existing.familyId,
    newAccessTokenHash: hashOpaqueToken(newAccessToken),
    newRefreshTokenHash: hashOpaqueToken(newRefreshToken),
    expiresAt: new Date(Date.now() + ttls.accessTtlMs),
    refreshExpiresAt: new Date(Date.now() + remainingRefreshMs),
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  const user = await findProfileByIdWithSubscription(existing.profileId);
  if (!user) {
    throw new AppError(401, 'SESSION_EXPIRED', 'Account no longer exists.');
  }

  return {
    user,
    tokens: {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      accessMaxAgeMs: ttls.accessTtlMs,
      refreshMaxAgeMs: remainingRefreshMs,
    },
  };
}

export async function logoutSession(
  sessionId: string | undefined,
  actorId: string | undefined,
  meta: RequestMeta,
): Promise<void> {
  if (sessionId) {
    await revokeSessionById(sessionId);
  }
  if (actorId) {
    await safeAudit({
      actorId,
      action: 'auth.logout',
      entityType: 'profiles',
      entityId: actorId,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      status: 'success',
    });
  }
}

export async function verifyEmailWithToken(rawToken: string, meta: RequestMeta): Promise<{ email: string }> {
  const tokenRow = await findActiveOneTimeToken(hashOpaqueToken(rawToken), 'email_verification');
  if (!tokenRow) {
    throw new BadRequestError('INVALID_OR_EXPIRED_TOKEN', 'Verification link is invalid or has expired.');
  }

  await markEmailVerifiedByToken(tokenRow.id, tokenRow.profileId);
  await safeAudit({
    actorId: tokenRow.profileId,
    action: 'auth.email_verified',
    entityType: 'profiles',
    entityId: tokenRow.profileId,
    requestId: meta.requestId,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
    status: 'success',
  });

  return { email: tokenRow.email };
}

export async function resendVerificationEmail(
  profileId: string,
  meta: RequestMeta,
): Promise<{ alreadyVerified: boolean; emailDispatch: EmailSendResult | null }> {
  const user = await findProfileByIdWithSubscription(profileId);
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User account not found.');
  }
  if (user.emailVerified) {
    return { alreadyVerified: true, emailDispatch: null };
  }

  const rawToken = generateOpaqueToken(32);
  await createOneTimeToken({
    profileId: user.id,
    tokenType: 'email_verification',
    tokenHash: hashOpaqueToken(rawToken),
    expiresAt: new Date(Date.now() + EMAIL_VERIFY_TTL_MS),
  });

  const env = loadServerEnv();
  const verifyUrl = `${env.appUrl}/${user.preferredLocale}/verify-email?token=${encodeURIComponent(rawToken)}`;
  const emailDispatch = await sendVerificationEmail({
    to: user.email,
    fullName: user.fullName,
    locale: user.preferredLocale,
    verifyUrl,
  });

  await safeAudit({
    actorId: user.id,
    action: 'auth.verification_email_requested',
    entityType: 'profiles',
    entityId: user.id,
    requestId: meta.requestId,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
    status: emailDispatch.sent ? 'success' : 'failure',
  });

  return { alreadyVerified: false, emailDispatch };
}

export async function requestPasswordReset(
  emailInput: string,
  meta: RequestMeta,
): Promise<{ emailDispatch: EmailSendResult | null }> {
  const email = emailInput.trim().toLowerCase();
  const found = await findAuthCredentialsByEmail(email);

  // Never leak whether the email exists.
  if (!found || found.account.status === 'suspended') {
    return { emailDispatch: null };
  }

  const rawToken = generateOpaqueToken(32);
  await createOneTimeToken({
    profileId: found.account.id,
    tokenType: 'password_reset',
    tokenHash: hashOpaqueToken(rawToken),
    expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
  });

  const env = loadServerEnv();
  const resetUrl = `${env.appUrl}/${found.account.preferredLocale}/reset-password?token=${encodeURIComponent(rawToken)}`;
  const emailDispatch = await sendPasswordResetEmail({
    to: found.account.email,
    fullName: found.account.fullName,
    locale: found.account.preferredLocale,
    resetUrl,
  });

  await safeAudit({
    actorId: found.account.id,
    action: 'auth.password_reset_requested',
    entityType: 'profiles',
    entityId: found.account.id,
    requestId: meta.requestId,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
    status: emailDispatch.sent ? 'success' : 'failure',
  });

  return { emailDispatch };
}

export async function resetPasswordWithToken(
  rawToken: string,
  newPassword: string,
  meta: RequestMeta,
): Promise<{ emailAlert: EmailSendResult }> {
  const tokenRow = await findActiveOneTimeToken(hashOpaqueToken(rawToken), 'password_reset');
  if (!tokenRow) {
    throw new BadRequestError('INVALID_OR_EXPIRED_TOKEN', 'Reset link is invalid or has expired.');
  }

  const newHash = await hashPasswordArgon2id(newPassword);
  await resetPasswordByToken(tokenRow.id, tokenRow.profileId, newHash);

  const emailAlert = await sendPasswordChangedEmail({
    to: tokenRow.email,
    fullName: tokenRow.fullName,
    locale: tokenRow.preferredLocale,
  });

  await safeAudit({
    actorId: tokenRow.profileId,
    action: 'auth.password_reset_completed',
    entityType: 'profiles',
    entityId: tokenRow.profileId,
    requestId: meta.requestId,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
    status: 'success',
  });

  return { emailAlert };
}

export async function changeUserPassword(
  profileId: string,
  sessionId: string,
  currentPassword: string,
  newPassword: string,
  meta: RequestMeta,
): Promise<{ emailAlert: EmailSendResult }> {
  const found = await findAuthCredentialsById(profileId);
  if (!found) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User account not found.');
  }

  const valid = await verifyPasswordArgon2id(found.passwordHash, currentPassword);
  if (!valid) {
    await safeAudit({
      actorId: profileId,
      action: 'auth.password_change_failed',
      entityType: 'profiles',
      entityId: profileId,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      status: 'failure',
    });
    throw new AppError(401, 'INVALID_CURRENT_PASSWORD', 'Current password is incorrect.');
  }

  const newHash = await hashPasswordArgon2id(newPassword);
  await updatePasswordAndRevokeOtherSessions(profileId, newHash, sessionId);

  const emailAlert = await sendPasswordChangedEmail({
    to: found.account.email,
    fullName: found.account.fullName,
    locale: found.account.preferredLocale,
  });

  await safeAudit({
    actorId: profileId,
    action: 'auth.password_changed',
    entityType: 'profiles',
    entityId: profileId,
    requestId: meta.requestId,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
    status: 'success',
  });

  return { emailAlert };
}
