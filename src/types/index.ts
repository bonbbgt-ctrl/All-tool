export type Locale = 'vi' | 'en';

export type ThemeMode = 'light' | 'dark' | 'system';

export type ResolvedTheme = 'light' | 'dark';

export type ToolTier = 'free' | 'pro';

export type ToolStatus = 'draft' | 'planned' | 'active' | 'maintenance' | 'archived';

export type RoleCode = 'super_admin' | 'admin' | 'editor' | 'user';

export interface RoleDefinition {
  id: string;
  code: RoleCode;
  name: string;
  description: string;
  permissions: string[];
}

export interface CategoryRecord {
  id: string;
  slug: string;
  iconName: string;
  name: Record<Locale, string>;
  description: Record<Locale, string>;
  sortOrder: number;
  toolCount: number;
  isActive: boolean;
}

export interface ToolTranslation {
  locale?: Locale;
  title: string;
  shortDescription: string;
  overview: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  capabilities: string[];
  inputLabel: string;
  outputLabel: string;
}

export interface ToolRecord {
  id: string;
  categoryId: string;
  categorySlug: string;
  slug: string;
  iconName: string;
  tier: ToolTier;
  status: ToolStatus;
  isFeatured: boolean;
  isPopular: boolean;
  isNew: boolean;
  usageLabel: Record<Locale, string>;
  publishedAt: string;
  sortOrder: number;
  freeDailyLimit?: number | null;
  proDailyLimit?: number | null;
  translations: Record<Locale, ToolTranslation>;
}

export interface BlogPostRecord {
  id: string;
  slug: string;
  categorySlug: string;
  coverImageUrl: string;
  authorName: string;
  authorRole: Record<Locale, string>;
  readingTimeMinutes: number;
  publishedAt: string;
  status: 'draft' | 'published' | 'archived';
  content: Record<
    Locale,
    {
      title: string;
      excerpt: string;
      sections: Array<{ heading: string; paragraphs: string[] }>;
      metaTitle: string;
      metaDescription: string;
    }
  >;
}

export interface FaqItem {
  id: string;
  question: Record<Locale, string>;
  answer: Record<Locale, string>;
}

export interface DemoUserProfile {
  id: string;
  fullName: string;
  email: string;
  role: RoleCode;
  planTier: 'free' | 'pro';
  preferredLocale: Locale;
  preferredTheme: ThemeMode;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: RoleCode;
  planTier: 'free' | 'pro' | 'team';
  avatarUrl: string | null;
  preferredLocale: Locale;
  preferredTheme: ThemeMode;
  status: 'active' | 'invited' | 'suspended';
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  lastLoginAt: string | null;
  passwordChangedAt: string | null;
  createdAt: string;
  subscription?: {
    planCode: string;
    planName: Record<Locale, string>;
    status: string;
    currentPeriodEnd: string | null;
  } | null;
}

export interface AuthSessionPayload {
  authenticated: boolean;
  user: AuthUser | null;
  csrfToken: string;
  databaseConfigured: boolean;
  emailConfigured: boolean;
}

export interface UserSecuritySummary {
  email: string;
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  passwordChangedAt: string | null;
  lastLoginAt: string | null;
  activeSessionsCount: number;
  sessions: Array<{
    id: string;
    ipAddress: string | null;
    userAgent: string | null;
    lastSeenAt: string;
    expiresAt: string;
    isCurrent: boolean;
  }>;
  recentEvents: Array<{
    action: string;
    status: string;
    ipAddress: string | null;
    createdAt: string;
  }>;
}

export interface AdminUserSummary {
  id: string;
  email: string;
  fullName: string;
  role: RoleCode;
  planTier: 'free' | 'pro' | 'team';
  status: 'active' | 'invited' | 'suspended';
  emailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface ApiMeta {
  requestId: string;
  timestamp: string;
  version: 'v1';
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta: ApiMeta;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string[] | string>;
  };
  meta: ApiMeta;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
