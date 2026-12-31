import { z } from 'zod';

export const localeSchema = z.enum(['vi', 'en']);
export const toolTierSchema = z.enum(['free', 'pro']);
export const themeSchema = z.enum(['light', 'dark', 'system']);
export const roleCodeSchema = z.enum(['user', 'admin', 'super_admin']);

export const passwordPolicySchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(128, 'Password must not exceed 128 characters')
  .refine((val) => /[a-z]/.test(val) && /[A-Z]/.test(val) && /\d/.test(val), {
    message: 'Password must contain uppercase, lowercase, and a number',
  });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
});

export const toolsQuerySchema = paginationQuerySchema.extend({
  locale: localeSchema.optional(),
  category: z.string().trim().max(80).optional(),
  tier: toolTierSchema.optional(),
  q: z.string().trim().max(120).optional(),
  featured: z.enum(['true', 'false']).optional(),
  popular: z.enum(['true', 'false']).optional(),
  recent: z.enum(['true', 'false']).optional(),
});

export const blogQuerySchema = paginationQuerySchema.extend({
  locale: localeSchema.optional(),
  category: z.string().trim().max(80).optional(),
});

export const toolUsageEventSchema = z.object({
  toolSlug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/, 'Invalid tool slug'),
  action: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^[a-z0-9._-]+$/, 'Invalid action name'),
  locale: localeSchema.default('vi'),
  status: z.enum(['started', 'succeeded', 'failed']).default('succeeded'),
  durationMs: z.number().int().min(0).max(600_000).optional(),
});

export const slugParamSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .regex(/^[a-z0-9-]+$/, 'Invalid slug format'),
});

export const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid identifier format'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address').max(255),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  rememberMe: z.boolean().optional(),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').max(120),
    email: z.string().trim().email('Invalid email address').max(255),
    password: passwordPolicySchema,
    confirmPassword: z.string().min(8).max(128),
    preferredLocale: localeSchema.optional(),
    acceptTerms: z.literal(true, {
      message: 'Please accept the terms to continue',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Invalid email address').max(255),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(16, 'Invalid or missing reset token').max(256),
    newPassword: passwordPolicySchema,
    confirmPassword: z.string().min(8).max(128),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(16, 'Invalid or missing verification token').max(256),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required').max(128),
    newPassword: passwordPolicySchema,
    confirmPassword: z.string().min(8).max(128),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from your current password',
    path: ['newPassword'],
  });

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Invalid email address').max(255).optional(),
  preferredLocale: localeSchema,
  preferredTheme: themeSchema.optional(),
});

export const profileMeUpdateSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  preferredLocale: localeSchema,
  preferredTheme: themeSchema.optional(),
});

export const adminRoleUpdateSchema = z.object({
  role: roleCodeSchema,
});

export const settingsUpdateSchema = z.object({
  preferredLocale: localeSchema,
  preferredTheme: themeSchema,
  productUpdates: z.boolean(),
  securityEmails: z.boolean(),
});

export const contactFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Invalid email address'),
  topic: z.enum(['general', 'tool_request', 'partnership', 'support']),
  message: z.string().trim().min(10, 'Please enter at least 10 characters').max(2000),
});

export const plansQuerySchema = z.object({
  locale: localeSchema.optional(),
  includeInactive: z.enum(['true', 'false']).optional(),
});

export const categoryInputSchema = z.object({
  slug: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/),
  iconName: z.string().trim().min(1).max(60).default('Boxes'),
  nameVi: z.string().trim().min(1).max(120),
  nameEn: z.string().trim().min(1).max(120),
  descriptionVi: z.string().trim().min(1).max(500),
  descriptionEn: z.string().trim().min(1).max(500),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export const toolTranslationInputSchema = z.object({
  locale: localeSchema,
  title: z.string().trim().min(1).max(160),
  shortDescription: z.string().trim().min(1).max(280),
  overview: z.string().trim().min(1).max(4000),
  metaTitle: z.string().trim().max(160).optional(),
  metaDescription: z.string().trim().max(320).optional(),
  keywords: z.array(z.string().trim().max(60)).max(20).default([]),
  capabilities: z.array(z.string().trim().max(200)).max(12).default([]),
  inputLabel: z.string().trim().max(160).optional(),
  outputLabel: z.string().trim().max(160).optional(),
});

export const toolInputSchema = z.object({
  categoryId: z.string().uuid(),
  slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9-]+$/),
  iconName: z.string().trim().min(1).max(60).default('Wrench'),
  tier: toolTierSchema.default('free'),
  status: z.enum(['draft', 'planned', 'active', 'maintenance', 'archived']).default('planned'),
  isFeatured: z.boolean().default(false),
  isPopular: z.boolean().default(false),
  isNew: z.boolean().default(false),
  usageLabelVi: z.string().trim().max(60).optional(),
  usageLabelEn: z.string().trim().max(60).optional(),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  translations: z.array(toolTranslationInputSchema).min(1).max(2),
});

export const adminUsersQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  role: roleCodeSchema.optional(),
  status: z.enum(['active', 'invited', 'suspended']).optional(),
});

export const adminUserStatusUpdateSchema = z.object({
  status: z.enum(['active', 'suspended']),
  reason: z.string().trim().max(240).optional(),
});

export const adminCategoryPatchSchema = z.object({
  slug: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/).optional(),
  iconName: z.string().trim().min(1).max(60).optional(),
  nameVi: z.string().trim().min(1).max(120).optional(),
  nameEn: z.string().trim().min(1).max(120).optional(),
  descriptionVi: z.string().trim().min(1).max(500).optional(),
  descriptionEn: z.string().trim().min(1).max(500).optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
  isActive: z.boolean().optional(),
});

export const adminToolPatchSchema = z.object({
  categoryId: z.string().uuid().optional(),
  slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9-]+$/).optional(),
  iconName: z.string().trim().min(1).max(60).optional(),
  tier: toolTierSchema.optional(),
  status: z.enum(['draft', 'planned', 'active', 'maintenance', 'archived']).optional(),
  isFeatured: z.boolean().optional(),
  isPopular: z.boolean().optional(),
  isNew: z.boolean().optional(),
  freeDailyLimit: z.number().int().min(0).max(1_000_000).nullable().optional(),
  proDailyLimit: z.number().int().min(0).max(1_000_000).nullable().optional(),
  usageLabelVi: z.string().trim().max(60).nullable().optional(),
  usageLabelEn: z.string().trim().max(60).nullable().optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
  translations: z.array(toolTranslationInputSchema).max(2).optional(),
});

export const adminToolCreateSchema = toolInputSchema.extend({
  freeDailyLimit: z.number().int().min(0).max(1_000_000).nullable().optional(),
  proDailyLimit: z.number().int().min(0).max(1_000_000).nullable().optional(),
});

const safeOptionalUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) => {
      if (!val) return true;
      if (val.startsWith('/')) return !val.startsWith('//');
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'URL must start with https://, http://, or /' },
  );

export const adminBlogStatusSchema = z.enum(['draft', 'scheduled', 'published', 'archived']);

export const adminBlogPostCreateSchema = z
  .object({
    slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9-]+$/),
    locale: localeSchema,
    categoryId: z.string().uuid().nullable().optional(),
    title: z.string().trim().min(2).max(200),
    excerpt: z.string().trim().min(4).max(360),
    contentMarkdown: z.string().trim().min(10).max(40_000),
    coverImageUrl: safeOptionalUrlSchema.optional(),
    readingTimeMinutes: z.coerce.number().int().min(1).max(120).default(4),
    status: adminBlogStatusSchema.default('draft'),
    scheduledAt: z.string().datetime({ offset: true }).nullable().optional(),
    metaTitle: z.string().trim().max(160).optional(),
    metaDescription: z.string().trim().max(320).optional(),
    canonicalUrl: safeOptionalUrlSchema.optional(),
    ogImageUrl: safeOptionalUrlSchema.optional(),
    isIndexable: z.boolean().default(true),
  })
  .refine((data) => data.status !== 'scheduled' || Boolean(data.scheduledAt), {
    message: 'Scheduled posts require a scheduled publish timestamp',
    path: ['scheduledAt'],
  });

export const adminBlogPostPatchSchema = z.object({
  slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9-]+$/).optional(),
  locale: localeSchema.optional(),
  categoryId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(2).max(200).optional(),
  excerpt: z.string().trim().min(4).max(360).optional(),
  contentMarkdown: z.string().trim().min(10).max(40_000).optional(),
  coverImageUrl: safeOptionalUrlSchema.nullable().optional(),
  readingTimeMinutes: z.coerce.number().int().min(1).max(120).optional(),
  status: adminBlogStatusSchema.optional(),
  scheduledAt: z.string().datetime({ offset: true }).nullable().optional(),
  metaTitle: z.string().trim().max(160).nullable().optional(),
  metaDescription: z.string().trim().max(320).nullable().optional(),
  canonicalUrl: safeOptionalUrlSchema.nullable().optional(),
  ogImageUrl: safeOptionalUrlSchema.nullable().optional(),
  isIndexable: z.boolean().optional(),
});

export const adminBlogQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  locale: localeSchema.optional(),
  status: adminBlogStatusSchema.optional(),
});

export const adminSeoSettingsSchema = z.object({
  metaTitleVi: z.string().trim().min(1).max(160),
  metaTitleEn: z.string().trim().min(1).max(160),
  metaDescriptionVi: z.string().trim().min(1).max(320),
  metaDescriptionEn: z.string().trim().min(1).max(320),
  canonicalBaseUrl: safeOptionalUrlSchema,
  ogDefaultImageUrl: safeOptionalUrlSchema.optional(),
  sitemapEnabled: z.boolean(),
  robotsAllowIndex: z.boolean(),
  robotsCustomNote: z.string().trim().max(300).optional(),
});

export const adminSystemSettingsSchema = z.object({
  brandName: z.string().trim().min(1).max(80),
  taglineVi: z.string().trim().max(200),
  taglineEn: z.string().trim().max(200),
  logoUrl: safeOptionalUrlSchema.optional(),
  supportEmail: z.string().trim().email().max(160),
  defaultLocale: localeSchema,
  defaultTheme: themeSchema,
  freeDailyQuota: z.coerce.number().int().min(0).max(1_000_000),
  proDailyQuota: z.coerce.number().int().min(0).max(1_000_000),
  maintenanceMode: z.boolean(),
});

export const adminAuditQuerySchema = paginationQuerySchema.extend({
  action: z.string().trim().max(100).optional(),
  entityType: z.string().trim().max(80).optional(),
  status: z.enum(['success', 'failure', 'denied']).optional(),
  q: z.string().trim().max(120).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type ProfileMeUpdateInput = z.infer<typeof profileMeUpdateSchema>;
export type AdminRoleUpdateInput = z.infer<typeof adminRoleUpdateSchema>;
export type AdminUsersQueryInput = z.infer<typeof adminUsersQuerySchema>;
export type AdminUserStatusUpdateInput = z.infer<typeof adminUserStatusUpdateSchema>;
export type AdminCategoryPatchInput = z.infer<typeof adminCategoryPatchSchema>;
export type AdminToolCreateInput = z.infer<typeof adminToolCreateSchema>;
export type AdminToolPatchInput = z.infer<typeof adminToolPatchSchema>;
export type AdminBlogPostCreateInput = z.infer<typeof adminBlogPostCreateSchema>;
export type AdminBlogPostPatchInput = z.infer<typeof adminBlogPostPatchSchema>;
export type AdminBlogQueryInput = z.infer<typeof adminBlogQuerySchema>;
export type AdminSeoSettingsInput = z.infer<typeof adminSeoSettingsSchema>;
export type AdminSystemSettingsInput = z.infer<typeof adminSystemSettingsSchema>;
export type AdminAuditQueryInput = z.infer<typeof adminAuditQuerySchema>;
export type SettingsUpdateInput = z.infer<typeof settingsUpdateSchema>;
export type ContactFormInput = z.infer<typeof contactFormSchema>;
export type ToolsQueryInput = z.infer<typeof toolsQuerySchema>;
export type PlansQueryInput = z.infer<typeof plansQuerySchema>;
export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type ToolInput = z.infer<typeof toolInputSchema>;
export type ToolUsageEventInput = z.infer<typeof toolUsageEventSchema>;
