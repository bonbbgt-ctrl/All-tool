import type { AdminUserSummary, Locale, ToolStatus, ToolTier } from '../../types';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminOverviewStats {
  toolsCount: number;
  activeToolsCount: number;
  categoriesCount: number;
  usersCount: number;
  newUsersLast30d: number;
  totalUsageEvents: number;
  freeUsersCount: number;
  proUsersCount: number;
  blogPostsCount: number;
  publishedBlogCount: number;
  growthSeries: Array<{
    date: string;
    newUsers: number;
    toolUsage: number;
  }>;
}

export interface AdminUserDetail extends AdminUserSummary {
  preferredLocale: Locale;
  preferredTheme: 'light' | 'dark' | 'system';
  emailVerifiedAt: string | null;
  activeSessionsCount: number;
  usageCount: number;
  recentAudit: Array<{
    id: string;
    action: string;
    entityType: string;
    status: string;
    ipAddress: string | null;
    createdAt: string;
    changes: Record<string, unknown>;
  }>;
  recentUsage: Array<{
    id: string;
    toolSlug: string;
    action: string;
    locale: string;
    status: string;
    createdAt: string;
  }>;
}

export interface AdminCategoryRecord {
  id: string;
  slug: string;
  iconName: string;
  nameVi: string;
  nameEn: string;
  descriptionVi: string;
  descriptionEn: string;
  sortOrder: number;
  isActive: boolean;
  toolCount: number;
}

export interface AdminToolTranslation {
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

export interface AdminToolRecord {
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
  freeDailyLimit: number | null;
  proDailyLimit: number | null;
  usageCount: number;
  usageLabelVi: string | null;
  usageLabelEn: string | null;
  sortOrder: number;
  translations: Record<Locale, AdminToolTranslation>;
}

export interface AdminBlogPostRecord {
  id: string;
  slug: string;
  locale: Locale;
  categoryId: string | null;
  categorySlug: string | null;
  authorId: string | null;
  authorEmail: string | null;
  title: string;
  excerpt: string;
  contentMarkdown: string;
  coverImageUrl: string | null;
  readingTimeMinutes: number;
  status: 'draft' | 'scheduled' | 'published' | 'archived';
  publishedAt: string | null;
  scheduledAt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  ogImageUrl: string | null;
  isIndexable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminSeoConfig {
  metaTitleVi: string;
  metaTitleEn: string;
  metaDescriptionVi: string;
  metaDescriptionEn: string;
  canonicalBaseUrl: string;
  ogDefaultImageUrl?: string;
  sitemapEnabled: boolean;
  robotsAllowIndex: boolean;
  robotsCustomNote?: string;
}

export interface AdminSystemConfig {
  brandName: string;
  taglineVi: string;
  taglineEn: string;
  logoUrl?: string;
  supportEmail: string;
  defaultLocale: Locale;
  defaultTheme: 'light' | 'dark' | 'system';
  freeDailyQuota: number;
  proDailyQuota: number;
  maintenanceMode: boolean;
}

export interface AdminAuditLogRow {
  id: string;
  actorId: string | null;
  actorEmail: string | null;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  requestId: string | null;
  ipAddress: string | null;
  status: string;
  changes: Record<string, unknown>;
  createdAt: string;
}
