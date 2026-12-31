import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adminBlogPostCreateSchema,
  adminRoleUpdateSchema,
  adminSeoSettingsSchema,
  adminSystemSettingsSchema,
  adminToolPatchSchema,
  changePasswordSchema,
  contactFormSchema,
  loginSchema,
  passwordPolicySchema,
  profileMeUpdateSchema,
  registerSchema,
  resetPasswordSchema,
  toolsQuerySchema,
  verifyEmailSchema,
} from './index';
import { sanitizeAuditPayload, sanitizeAuditRecord } from '../modules/shared/auditSanitizer';

test('loginSchema validates email and password length', () => {
  assert.equal(loginSchema.safeParse({ email: 'bad', password: '123' }).success, false);
  assert.equal(
    loginSchema.safeParse({ email: 'user@toolnova.example', password: 'Password123!' }).success,
    true,
  );
});

test('registerSchema enforces matching strong passwords and terms acceptance', () => {
  const weak = registerSchema.safeParse({
    fullName: 'Minh Anh',
    email: 'user@toolnova.example',
    password: 'password123',
    confirmPassword: 'password123',
    acceptTerms: true,
  });
  assert.equal(weak.success, false);

  const mismatch = registerSchema.safeParse({
    fullName: 'Minh Anh',
    email: 'user@toolnova.example',
    password: 'Password123!',
    confirmPassword: 'DifferentPassword1!',
    acceptTerms: true,
  });
  assert.equal(mismatch.success, false);

  const valid = registerSchema.safeParse({
    fullName: 'Minh Anh',
    email: 'user@toolnova.example',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    acceptTerms: true,
  });
  assert.equal(valid.success, true);
});

test('Phase 2.2 auth and profile schemas enforce policy constraints', () => {
  assert.equal(passwordPolicySchema.safeParse('short1A').success, false);
  assert.equal(passwordPolicySchema.safeParse('alllowercase123').success, false);
  assert.equal(passwordPolicySchema.safeParse('ValidPass123').success, true);

  assert.equal(verifyEmailSchema.safeParse({ token: 'short' }).success, false);
  assert.equal(verifyEmailSchema.safeParse({ token: 'a'.repeat(32) }).success, true);

  assert.equal(
    resetPasswordSchema.safeParse({
      token: 'a'.repeat(32),
      newPassword: 'NewPassword123',
      confirmPassword: 'NewPassword123',
    }).success,
    true,
  );

  assert.equal(
    changePasswordSchema.safeParse({
      currentPassword: 'OldPassword1',
      newPassword: 'OldPassword1',
      confirmPassword: 'OldPassword1',
    }).success,
    false,
  );
  assert.equal(
    changePasswordSchema.safeParse({
      currentPassword: 'OldPassword1',
      newPassword: 'NewPassword2',
      confirmPassword: 'NewPassword2',
    }).success,
    true,
  );

  // User self-profile schema must strip/ignore unexpected fields like role
  const parsedProfile = profileMeUpdateSchema.safeParse({
    fullName: 'Nguyen Van A',
    preferredLocale: 'vi',
    preferredTheme: 'dark',
    role: 'super_admin',
  });
  assert.equal(parsedProfile.success, true);
  if (parsedProfile.success) {
    assert.equal('role' in parsedProfile.data, false);
  }

  assert.equal(adminRoleUpdateSchema.safeParse({ role: 'admin' }).success, true);
  assert.equal(adminRoleUpdateSchema.safeParse({ role: 'owner' }).success, false);
});

test('contactFormSchema and toolsQuerySchema parse expected defaults', () => {
  const parsed = toolsQuerySchema.parse({ category: 'pdf-tools' });
  assert.equal(parsed.page, 1);
  assert.equal(parsed.limit, 24);
  assert.equal(parsed.category, 'pdf-tools');

  assert.equal(
    contactFormSchema.safeParse({
      fullName: 'Lan',
      email: 'lan@example.com',
      topic: 'tool_request',
      message: 'Please add a WebP cropper tool.',
    }).success,
    true,
  );
});

test('Phase 2.3 audit sanitizer recursively redacts secrets, tokens, and argon2 hashes', () => {
  const sanitized = sanitizeAuditRecord({
    action: 'admin.test',
    password: 'SecretValue123!',
    nested: {
      refreshToken: 'tok_live_abc',
      smtpPass: 'mail-secret',
      api_key: 'sk-12345',
      rawHash: '$argon2id$v=19$m=19456,t=2,p=1$fakehash',
      safeLabel: 'ToolNova CMS',
    },
    items: [{ cookie: 'tn_session=xyz', ok: true }],
  });

  assert.equal(sanitized.action, 'admin.test');
  assert.equal(sanitized.password, '[REDACTED]');
  const nested = sanitized.nested as Record<string, unknown>;
  assert.equal(nested.refreshToken, '[REDACTED]');
  assert.equal(nested.smtpPass, '[REDACTED]');
  assert.equal(nested.api_key, '[REDACTED]');
  assert.equal(nested.rawHash, '[REDACTED]');
  assert.equal(nested.safeLabel, 'ToolNova CMS');
  const items = sanitized.items as Array<Record<string, unknown>>;
  assert.equal(items[0].cookie, '[REDACTED]');
  assert.equal(items[0].ok, true);
  assert.equal(sanitizeAuditPayload('$argon2id$v=19$secret'), '[REDACTED]');
});

test('Phase 2.3 admin CMS schemas validate scheduling, safe URLs, and quotas', () => {
  // Scheduled post requires scheduledAt
  const missingSchedule = adminBlogPostCreateSchema.safeParse({
    slug: 'future-post',
    locale: 'vi',
    title: 'Bài viết lên lịch',
    excerpt: 'Mô tả ngắn cho bài viết.',
    contentMarkdown: 'Nội dung markdown đủ dài để hợp lệ.',
    status: 'scheduled',
  });
  assert.equal(missingSchedule.success, false);

  const validSchedule = adminBlogPostCreateSchema.safeParse({
    slug: 'future-post',
    locale: 'vi',
    title: 'Bài viết lên lịch',
    excerpt: 'Mô tả ngắn cho bài viết.',
    contentMarkdown: 'Nội dung markdown đủ dài để hợp lệ.',
    status: 'scheduled',
    scheduledAt: '2027-01-15T09:00:00+07:00',
    coverImageUrl: 'https://example.com/cover.png',
    canonicalUrl: '/vi/blog/future-post',
  });
  assert.equal(validSchedule.success, true);

  // Reject javascript: and protocol-relative URLs
  const badUrl = adminBlogPostCreateSchema.safeParse({
    slug: 'xss-post',
    locale: 'en',
    title: 'Bad URL test',
    excerpt: 'Short excerpt text.',
    contentMarkdown: 'Valid markdown body content.',
    status: 'draft',
    coverImageUrl: 'javascript:alert(1)',
  });
  assert.equal(badUrl.success, false);

  const protocolRelative = adminSeoSettingsSchema.safeParse({
    metaTitleVi: 'ToolNova',
    metaTitleEn: 'ToolNova',
    metaDescriptionVi: 'Mô tả',
    metaDescriptionEn: 'Description',
    canonicalBaseUrl: '//evil.example.com',
    sitemapEnabled: true,
    robotsAllowIndex: true,
  });
  assert.equal(protocolRelative.success, false);

  assert.equal(
    adminSeoSettingsSchema.safeParse({
      metaTitleVi: 'ToolNova',
      metaTitleEn: 'ToolNova',
      metaDescriptionVi: 'Mô tả',
      metaDescriptionEn: 'Description',
      canonicalBaseUrl: 'https://toolnova.example',
      ogDefaultImageUrl: '/og-default.png',
      sitemapEnabled: true,
      robotsAllowIndex: false,
    }).success,
    true,
  );

  assert.equal(
    adminSystemSettingsSchema.safeParse({
      brandName: 'ToolNova',
      taglineVi: 'Bộ công cụ SaaS',
      taglineEn: 'SaaS Utility Suite',
      logoUrl: '/logo.svg',
      supportEmail: 'support@toolnova.example',
      defaultLocale: 'vi',
      defaultTheme: 'light',
      freeDailyQuota: 20,
      proDailyQuota: 500,
      maintenanceMode: false,
    }).success,
    true,
  );

  assert.equal(
    adminToolPatchSchema.safeParse({
      status: 'active',
      isFeatured: true,
      freeDailyLimit: 10,
      proDailyLimit: -1,
    }).success,
    false,
  );
  assert.equal(
    adminToolPatchSchema.safeParse({
      status: 'active',
      isFeatured: true,
      freeDailyLimit: 10,
      proDailyLimit: 200,
    }).success,
    true,
  );
});
