import { lazy, Suspense, useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ClipboardList,
  FileText,
  Globe,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldAlert,
  Sun,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useApp } from '../../hooks/useAppContext';
import { useAuth } from '../../hooks/useAuth';
import { formatAuthError } from '../../lib/authErrors';
import { cn } from '../../lib/cn';
import { DICT } from '../../lib/i18n';
import { buildAdminPath, buildLocalePath } from '../../lib/routes';
import type { AuthUser, Locale } from '../../types';
import { AppLink } from '../../components/layout/AppLink';
import { Badge } from '../../components/ui/Badge';
import { Button, buttonClassName } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ToolNovaLogo } from '../../components/ui/Logo';
import { RouteFallback } from '../../components/ui/RouteFallback';
import { AdminGrowthChart } from './AdminCharts';
import type { AdminOverviewStats } from './types';

const AdminAuditSection = lazy(() =>
  import('./AdminAuditSection').then((m) => ({ default: m.AdminAuditSection })),
);
const AdminBlogSection = lazy(() =>
  import('./AdminBlogSection').then((m) => ({ default: m.AdminBlogSection })),
);
const AdminSeoSection = lazy(() =>
  import('./AdminSeoSettingsSection').then((m) => ({ default: m.AdminSeoSection })),
);
const AdminSystemSettingsSection = lazy(() =>
  import('./AdminSeoSettingsSection').then((m) => ({ default: m.AdminSystemSettingsSection })),
);
const AdminToolsSection = lazy(() =>
  import('./AdminToolsSection').then((m) => ({ default: m.AdminToolsSection })),
);
const AdminUsersSection = lazy(() =>
  import('./AdminUsersSection').then((m) => ({ default: m.AdminUsersSection })),
);

export function AdminPage({ section }: { section: string }) {
  const { resolvedTheme, toggleTheme, t: appT } = useApp();
  const {
    user,
    authenticated,
    loading,
    databaseConfigured,
    apiFetch,
    applyAuthenticatedUser,
    logout,
  } = useAuth();

  const [adminLocale, setAdminLocale] = useState<Locale>('vi');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Admin inline login gate state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Dashboard stats
  const [overview, setOverview] = useState<AdminOverviewStats | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const t = DICT[adminLocale];
  const isVi = adminLocale === 'vi';
  const isAdmin = authenticated && (user?.role === 'admin' || user?.role === 'super_admin');
  const isSuperAdmin = authenticated && user?.role === 'super_admin';

  const sidebarItems = [
    { id: 'overview', label: t.admin.nav.overview, icon: LayoutDashboard, href: buildAdminPath('overview') },
    { id: 'users', label: t.admin.nav.users, icon: Users, href: buildAdminPath('users') },
    { id: 'tools', label: t.admin.nav.tools, icon: Wrench, href: buildAdminPath('tools') },
    { id: 'content', label: 'Blog CMS', icon: FileText, href: buildAdminPath('content') },
    { id: 'seo', label: t.admin.nav.seo, icon: Globe, href: buildAdminPath('seo') },
    { id: 'settings', label: t.admin.nav.settings, icon: Settings, href: buildAdminPath('settings') },
    { id: 'audit', label: isVi ? 'Nhật ký hệ thống' : 'Audit Log', icon: ClipboardList, href: buildAdminPath('audit') },
  ];

  const loadOverview = useCallback(async () => {
    if (!isAdmin || (section && section !== 'overview')) return;
    setOverviewLoading(true);
    setOverviewError(null);
    const res = await apiFetch<AdminOverviewStats>('/api/v1/admin/overview');
    if (res.ok && res.data) {
      setOverview(res.data);
    } else {
      setOverviewError(formatAuthError(adminLocale, res.error?.code, res.error?.message));
    }
    setOverviewLoading(false);
  }, [isAdmin, section, apiFetch, adminLocale]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleAdminSignIn = async (event: FormEvent) => {
    event.preventDefault();
    setLoginError(null);
    setLoginSubmitting(true);
    try {
      const result = await apiFetch<{ user: AuthUser; csrfToken: string }>('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword, rememberMe: false }),
      });
      if (!result.ok || !result.data) {
        setLoginError(formatAuthError(adminLocale, result.error?.code, result.error?.message));
        return;
      }
      applyAuthenticatedUser(result.data.user, result.data.csrfToken);
      setLoginPassword('');
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setOverview(null);
  };

  const renderSection = () => {
    switch (section) {
      case 'users':
        return (
          <AdminUsersSection
            locale={adminLocale}
            isSuperAdmin={isSuperAdmin}
            currentUserId={user?.id}
          />
        );
      case 'tools':
        return <AdminToolsSection locale={adminLocale} />;
      case 'content':
        return <AdminBlogSection locale={adminLocale} />;
      case 'seo':
        return <AdminSeoSection locale={adminLocale} />;
      case 'settings':
        return (
          <AdminSystemSettingsSection locale={adminLocale} isSuperAdmin={isSuperAdmin} />
        );
      case 'audit':
        return <AdminAuditSection locale={adminLocale} />;
      default:
        if (overviewLoading) {
          return (
            <div className="tn-surface p-6 text-sm text-slate-600 dark:text-slate-400">
              {t.common.loading}
            </div>
          );
        }
        if (overviewError) {
          return (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{overviewError}</p>
            </div>
          );
        }
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
              {[
                { label: isVi ? 'Tổng người dùng' : 'Total users', value: overview?.usersCount ?? 0 },
                { label: isVi ? 'Người dùng mới (30 ngày)' : 'New users (30d)', value: overview?.newUsersLast30d ?? 0 },
                { label: isVi ? 'Công cụ hoạt động' : 'Active tools', value: `${overview?.activeToolsCount ?? 0} / ${overview?.toolsCount ?? 0}` },
                { label: isVi ? 'Lượt sử dụng' : 'Usage events', value: overview?.totalUsageEvents ?? 0 },
                { label: isVi ? 'Gói Free / Pro' : 'Free / Pro users', value: `${overview?.freeUsersCount ?? 0} / ${overview?.proUsersCount ?? 0}` },
                { label: isVi ? 'Bài viết đã xuất bản' : 'Published articles', value: `${overview?.publishedBlogCount ?? 0} / ${overview?.blogPostsCount ?? 0}` },
              ].map((stat) => (
                <div key={stat.label} className="tn-surface p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
                  <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {overview ? (
              <AdminGrowthChart series={overview.growthSeries} locale={adminLocale} />
            ) : null}
          </div>
        );
    }
  };

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <ToolNovaLogo />
          <Badge tone="info" size="sm">
            Admin
          </Badge>
        </div>
        {onNavigate ? (
          <button
            type="button"
            onClick={onNavigate}
            aria-label={appT.common.closeMenu}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto p-3">
        {sidebarItems.map((item) => {
          const Icon = item.icon;
          const isActive = (section || 'overview') === item.id;
          return (
            <AppLink
              key={item.id}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              onClick={onNavigate}
              className={cn(
                'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors',
                isActive
                  ? 'bg-slate-900 text-white dark:bg-blue-600 dark:text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </AppLink>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-slate-200 p-3 dark:border-slate-800">
        {authenticated ? (
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              void handleLogout();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.account.logoutAction}</span>
          </button>
        ) : null}
        <AppLink
          href={buildLocalePath(adminLocale)}
          onClick={onNavigate}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t.admin.backToSite}</span>
        </AppLink>
      </div>
    </div>
  );

  const renderGateOrContent = () => {
    if (loading) {
      return (
        <div className="tn-surface max-w-md p-6 text-sm text-slate-600 dark:text-slate-400">
          {t.common.loading}
        </div>
      );
    }

    if (!authenticated) {
      return (
        <div className="tn-surface mx-auto max-w-md p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <Lock className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {isVi ? 'Xác thực quản trị viên' : 'Administrator sign-in'}
            </h2>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {isVi
              ? 'Khu vực /thuybgt yêu cầu phiên đăng nhập admin hoặc super_admin được xác thực phía server. Không có tài khoản quản trị mặc định.'
              : 'The /thuybgt console requires a server-verified admin or super_admin session. No default admin account is seeded.'}
          </p>

          {!databaseConfigured ? (
            <div
              role="status"
              className="mt-4 rounded-lg border border-amber-200 bg-amber-50/75 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
            >
              <p className="font-semibold">{t.account.dbNotConfiguredTitle}</p>
              <p className="mt-0.5">{t.account.dbNotConfiguredBody}</p>
            </div>
          ) : null}

          <form onSubmit={handleAdminSignIn} className="mt-5 space-y-4">
            {loginError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/80 px-3 py-2 text-xs text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{loginError}</span>
              </div>
            ) : null}
            <Input
              type="email"
              required
              autoComplete="email"
              label={t.account.email}
              placeholder="admin@example.com"
              value={loginEmail}
              onChange={(event) => setLoginEmail(event.target.value)}
            />
            <Input
              type="password"
              required
              autoComplete="current-password"
              label={t.account.password}
              placeholder="••••••••••"
              value={loginPassword}
              onChange={(event) => setLoginPassword(event.target.value)}
            />
            <Button type="submit" className="w-full" size="lg" disabled={loginSubmitting}>
              {loginSubmitting ? t.common.loading : t.account.loginAction}
            </Button>
          </form>
        </div>
      );
    }

    if (!isAdmin) {
      return (
        <div className="tn-surface mx-auto max-w-md p-6 sm:p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
            {isVi ? '403 — Từ chối truy cập' : '403 — Access denied'}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {isVi
              ? `Tài khoản ${user?.email} có vai trò "${user?.role}" nên không được phép truy cập khu vực quản trị.`
              : `Account ${user?.email} holds role "${user?.role}" and cannot access the admin console.`}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <Button variant="secondary" onClick={handleLogout}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{t.account.logoutAction}</span>
            </Button>
            <AppLink
              href={buildLocalePath(adminLocale)}
              className={buttonClassName({ variant: 'primary', size: 'md' })}
            >
              {t.admin.backToSite}
            </AppLink>
          </div>
        </div>
      );
    }

    return (
      <Suspense fallback={<RouteFallback label={adminLocale === 'vi' ? 'Đang tải...' : 'Loading...'} />}>
        {renderSection()}
      </Suspense>
    );
  };

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-[#0B1120]">
      {/* Standalone Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F172A]">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label={appT.common.closeMenu}
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[1px] cursor-default"
          />
          <aside className="tn-safe-drawer fixed inset-y-0 left-0 z-50 w-64 max-w-[82vw] border-r border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#0F172A]">
            {renderSidebarContent(() => setMobileSidebarOpen(false))}
          </aside>
        </div>
      ) : null}

      {/* Main Standalone Admin Column */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 dark:border-slate-800 dark:bg-[#0B1120]/95">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label={appT.common.openMenu}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 lg:hidden dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg dark:text-white">
              {t.admin.title}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div
              role="group"
              aria-label={appT.common.switchLanguage}
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-900"
            >
              <button
                type="button"
                onClick={() => setAdminLocale('vi')}
                aria-pressed={adminLocale === 'vi'}
                className={cn(
                  'h-7 rounded-md px-2 text-xs font-medium transition-colors cursor-pointer',
                  adminLocale === 'vi'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
                )}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => setAdminLocale('en')}
                aria-pressed={adminLocale === 'en'}
                className={cn(
                  'h-7 rounded-md px-2 text-xs font-medium transition-colors cursor-pointer',
                  adminLocale === 'en'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
                )}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={t.theme.toggleLabel}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {renderGateOrContent()}
        </main>
      </div>
    </div>
  );
}
