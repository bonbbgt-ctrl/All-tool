import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Camera,
  CheckCircle2,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MailWarning,
  Settings,
  ShieldCheck,
  User,
} from 'lucide-react';
import { z } from 'zod';
import { DEMO_TOOLS } from '../../data/demoCatalog';
import { useApp } from '../../hooks/useAppContext';
import { useAuth } from '../../hooks/useAuth';
import { formatAuthError, formatPasswordHint } from '../../lib/authErrors';
import { cn } from '../../lib/cn';
import {
  passwordPolicySchema,
  profileMeUpdateSchema,
  type ProfileMeUpdateInput,
} from '../../schemas';
import type { AuthUser, Locale, ThemeMode, UserSecuritySummary } from '../../types';
import { AppLink } from '../../components/layout/AppLink';
import { NoticeBanner } from '../../components/layout/NoticeBanner';
import { ToolCard } from '../../components/layout/ToolCard';
import { Badge } from '../../components/ui/Badge';
import { Button, buttonClassName } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';

function AccountLayout({
  active,
  title,
  subtitle,
  children,
}: {
  active: 'dashboard' | 'profile' | 'settings' | 'subscription';
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const { t, locale, localePath, navigate, pushToast } = useApp();
  const { user, authenticated, loading, databaseConfigured, logout } = useAuth();

  const navLinks = [
    { id: 'dashboard', label: t.account.dashboardNav.overview, href: localePath('dashboard'), icon: LayoutDashboard },
    { id: 'profile', label: t.account.dashboardNav.profile, href: localePath('profile'), icon: User },
    { id: 'settings', label: t.account.dashboardNav.settings, href: localePath('settings'), icon: Settings },
    { id: 'subscription', label: t.account.dashboardNav.subscription, href: localePath('subscription'), icon: CreditCard },
  ] as const;

  const handleLogout = async () => {
    await logout();
    pushToast({
      title: locale === 'vi' ? 'Đã đăng xuất' : 'Signed out',
      tone: 'info',
    });
    navigate(localePath('login'));
  };

  return (
    <div className="tn-page">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="tn-heading-page">{title}</h1>
          <p className="tn-subtitle">{subtitle}</p>
        </div>
        {authenticated && user ? (
          <div className="flex items-center gap-2">
            <Badge tone={user.emailVerified ? 'free' : 'neutral'} size="sm">
              {user.emailVerified ? t.account.verifiedBadge : t.account.unverifiedBadge}
            </Badge>
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.account.logoutAction}</span>
            </Button>
          </div>
        ) : null}
      </div>

      {!loading && !databaseConfigured ? (
        <NoticeBanner
          title={t.account.dbNotConfiguredTitle}
          body={t.account.dbNotConfiguredBody}
          className="mb-5"
        />
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
        <aside className="min-w-0 lg:col-span-3 lg:sticky lg:top-20">
          <nav
            aria-label="Account"
            className="tn-surface flex flex-row justify-start gap-1 overflow-x-auto p-1.5 lg:flex-col lg:gap-1"
          >
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isCurrent = active === item.id;
              return (
                <AppLink
                  key={item.id}
                  href={item.href}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={cn(
                    'flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors lg:justify-start lg:gap-2 lg:px-3 lg:text-[13.5px]',
                    isCurrent
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white',
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 lg:h-4 lg:w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </AppLink>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0 lg:col-span-9 space-y-4">
          {loading ? (
            <div className="tn-surface p-6 text-sm text-slate-600 dark:text-slate-400">
              {t.common.loading}
            </div>
          ) : !authenticated ? (
            <div className="tn-surface p-5 sm:p-6">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {locale === 'vi'
                  ? 'Đăng nhập để quản lý tài khoản của bạn'
                  : 'Sign in to manage your account'}
              </h2>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {locale === 'vi'
                  ? 'Khu vực tài khoản chỉ hiển thị dữ liệu cá nhân khi phiên đăng nhập được xác thực trên máy chủ.'
                  : 'Your account dashboard only loads personal records after server-side session verification.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <AppLink
                  href={localePath('login')}
                  className={buttonClassName({ variant: 'primary', size: 'md' })}
                >
                  {t.account.loginAction}
                </AppLink>
                <AppLink
                  href={localePath('register')}
                  className={buttonClassName({ variant: 'secondary', size: 'md' })}
                >
                  {t.account.registerAction}
                </AppLink>
              </div>
            </div>
          ) : (
            children
          )}
        </div>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { locale, t, localePath } = useApp();
  const { user } = useAuth();
  const sampleTools = DEMO_TOOLS.filter((tool) => tool.isPopular).slice(0, 3);

  return (
    <AccountLayout
      active="dashboard"
      title={t.account.dashboardTitle}
      subtitle={t.account.dashboardSubtitle}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="tn-surface p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {locale === 'vi' ? 'Gói hiện tại' : 'Plan'}
          </p>
          <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
            {user?.subscription?.planName?.[locale] ?? (user?.planTier?.toUpperCase() || 'FREE')}
          </p>
        </div>
        <div className="tn-surface p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {locale === 'vi' ? 'Vai trò' : 'Role'}
          </p>
          <p className="mt-1 font-mono text-base font-semibold text-slate-900 dark:text-white">
            {user?.role ?? 'user'}
          </p>
        </div>
        <div className="tn-surface p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {locale === 'vi' ? 'Trạng thái email' : 'Email status'}
          </p>
          <p className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
            {user?.emailVerified ? t.account.verifiedBadge : t.account.unverifiedBadge}
          </p>
        </div>
      </div>

      {user ? (
        <div className="tn-surface p-4 sm:p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {user.fullName}
              </p>
              <p className="truncate text-xs text-slate-600 dark:text-slate-400">{user.email}</p>
            </div>
            <AppLink
              href={localePath('settings')}
              className={buttonClassName({ variant: 'secondary', size: 'sm' })}
            >
              {t.account.securityTitle}
            </AppLink>
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 sm:text-base dark:text-white">
            {locale === 'vi' ? 'Công cụ tham khảo nhanh' : 'Quick access templates'}
          </h2>
          <AppLink
            href={localePath('tools')}
            className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            {t.common.viewAll}
          </AppLink>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-3">
          {sampleTools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      </div>
    </AccountLayout>
  );
}

export function ProfilePage() {
  const { locale, setLocale, setThemeMode, t, pushToast } = useApp();
  const { user, apiFetch, applyAuthenticatedUser } = useAuth();
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [avatarNotice, setAvatarNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileMeUpdateInput>({
    resolver: zodResolver(profileMeUpdateSchema),
    defaultValues: {
      fullName: user?.fullName ?? '',
      preferredLocale: user?.preferredLocale ?? locale,
      preferredTheme: user?.preferredTheme ?? 'system',
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        fullName: user.fullName,
        preferredLocale: user.preferredLocale,
        preferredTheme: user.preferredTheme,
      });
    }
  }, [user, reset]);

  const onSubmit = async (values: ProfileMeUpdateInput) => {
    setErrorMsg(null);
    setSaving(true);
    try {
      const result = await apiFetch<{ user: AuthUser }>('/api/v1/users/me/profile', {
        method: 'PATCH',
        body: JSON.stringify(values),
      });
      if (!result.ok || !result.data) {
        setErrorMsg(formatAuthError(locale, result.error?.code, result.error?.message));
        return;
      }
      applyAuthenticatedUser(result.data.user);
      setLocale(result.data.user.preferredLocale);
      setThemeMode(result.data.user.preferredTheme);
      pushToast({
        title: locale === 'vi' ? 'Đã lưu hồ sơ vào PostgreSQL' : 'Profile saved',
        tone: 'success',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarPlaceholderClick = async () => {
    const result = await apiFetch('/api/v1/users/me/avatar', { method: 'POST' });
    setAvatarNotice(formatAuthError(locale, result.error?.code, result.error?.message));
  };

  const initials = (user?.fullName || user?.email || 'TN')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <AccountLayout
      active="profile"
      title={t.account.profileTitle}
      subtitle={t.account.profileSubtitle}
    >
      <div className="tn-surface max-w-xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blue-600 text-base font-bold text-white">
            {initials || 'TN'}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.account.avatarTitle}
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {t.account.avatarSubtitle}
            </p>
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={handleAvatarPlaceholderClick}>
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{locale === 'vi' ? 'Chọn ảnh' : 'Upload'}</span>
          </Button>
        </div>
        {avatarNotice ? (
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            {avatarNotice}
          </p>
        ) : null}
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="tn-surface max-w-xl space-y-5 p-5 sm:p-6"
      >
        {errorMsg ? (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50/80 px-3 py-2 text-xs text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200"
          >
            {errorMsg}
          </p>
        ) : null}
        <Input
          label={t.account.fullName}
          error={errors.fullName?.message}
          {...register('fullName')}
        />
        <Input
          type="email"
          label={t.account.email}
          value={user?.email ?? ''}
          readOnly
          disabled
          helper={
            locale === 'vi'
              ? 'Email đăng nhập chỉ xem ở phiên bản này.'
              : 'Account email is read-only in this version.'
          }
        />
        <Select
          label={locale === 'vi' ? 'Ngôn ngữ hiển thị' : 'Display language'}
          {...register('preferredLocale')}
        >
          <option value="vi">Tiếng Việt</option>
          <option value="en">English</option>
        </Select>
        <Select
          label={locale === 'vi' ? 'Chế độ màu sắc' : 'Color theme'}
          {...register('preferredTheme')}
        >
          <option value="light">{t.theme.light}</option>
          <option value="dark">{t.theme.dark}</option>
          <option value="system">{t.theme.system}</option>
        </Select>
        <div className="pt-1">
          <Button type="submit" disabled={saving}>
            {saving ? t.common.loading : t.common.save}
          </Button>
        </div>
      </form>
    </AccountLayout>
  );
}

const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordPolicySchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ChangePasswordFormInput = z.infer<typeof changePasswordFormSchema>;

export function SettingsPage() {
  const { locale, setLocale, themeMode, setThemeMode, t, pushToast } = useApp();
  const { user, authenticated, apiFetch, emailConfigured } = useAuth();
  const [security, setSecurity] = useState<UserSecuritySummary | null>(null);
  const [securityError, setSecurityError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [pwSubmitting, setPwSubmitting] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormInput>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  useEffect(() => {
    if (!authenticated) {
      return;
    }
    let active = true;
    void apiFetch<UserSecuritySummary>('/api/v1/users/me/security').then((res) => {
      if (!active) return;
      if (res.ok && res.data) {
        setSecurity(res.data);
        setSecurityError(null);
      } else {
        setSecurityError(formatAuthError(locale, res.error?.code, res.error?.message));
      }
    });
    return () => {
      active = false;
    };
  }, [authenticated, apiFetch, locale]);

  const handleSavePrefs = () => {
    pushToast({
      title: locale === 'vi' ? 'Đã lưu tùy chọn giao diện' : 'Preferences saved locally',
      tone: 'success',
    });
  };

  const handleResendVerification = async () => {
    setResending(true);
    try {
      const result = await apiFetch<{
        alreadyVerified: boolean;
        emailSent: boolean;
        emailConfigured: boolean;
      }>('/api/v1/auth/resend-verification', { method: 'POST' });

      if (!result.ok || !result.data) {
        pushToast({
          title: formatAuthError(locale, result.error?.code, result.error?.message),
          tone: 'error',
        });
        return;
      }

      if (result.data.alreadyVerified) {
        pushToast({
          title: locale === 'vi' ? 'Email đã được xác minh' : 'Email already verified',
          tone: 'success',
        });
      } else if (result.data.emailSent) {
        pushToast({
          title: locale === 'vi' ? 'Đã gửi email xác minh' : 'Verification email sent',
          tone: 'success',
        });
      } else {
        pushToast({
          title: t.account.emailNotConfiguredTitle,
          description: t.account.emailNotConfiguredBody,
          tone: 'info',
        });
      }
    } finally {
      setResending(false);
    }
  };

  const onPasswordSubmit = async (values: ChangePasswordFormInput) => {
    setPwError(null);
    setPwSuccess(null);
    setPwSubmitting(true);
    try {
      const result = await apiFetch<{ passwordChanged: boolean; emailAlertSent: boolean }>(
        '/api/v1/auth/change-password',
        {
          method: 'POST',
          body: JSON.stringify({
            currentPassword: values.currentPassword,
            newPassword: values.newPassword,
            confirmPassword: values.confirmPassword,
          }),
        },
      );
      if (!result.ok) {
        setPwError(formatAuthError(locale, result.error?.code, result.error?.message));
        return;
      }
      reset();
      setPwSuccess(
        locale === 'vi'
          ? 'Đã đổi mật khẩu và thu hồi các phiên đăng nhập khác.'
          : 'Password updated and other active sessions were revoked.',
      );
      const refreshed = await apiFetch<UserSecuritySummary>('/api/v1/users/me/security');
      if (refreshed.ok && refreshed.data) {
        setSecurity(refreshed.data);
      }
    } finally {
      setPwSubmitting(false);
    }
  };

  return (
    <AccountLayout
      active="settings"
      title={t.account.settingsTitle}
      subtitle={t.account.settingsSubtitle}
    >
      <div className="tn-surface max-w-2xl space-y-5 p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          {locale === 'vi' ? 'Giao diện & ngôn ngữ' : 'Appearance & language'}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label={locale === 'vi' ? 'Chế độ màu sắc' : 'Color theme'}
            value={themeMode}
            onChange={(event) => setThemeMode(event.target.value as ThemeMode)}
          >
            <option value="light">{t.theme.light}</option>
            <option value="dark">{t.theme.dark}</option>
            <option value="system">{t.theme.system}</option>
          </Select>

          <Select
            label={locale === 'vi' ? 'Ngôn ngữ mặc định' : 'Default language'}
            value={locale}
            onChange={(event) => setLocale(event.target.value as Locale)}
          >
            <option value="vi">Tiếng Việt</option>
            <option value="en">English</option>
          </Select>
        </div>
        <Button onClick={handleSavePrefs} variant="secondary">
          {t.common.save}
        </Button>
      </div>

      <div className="tn-surface max-w-2xl space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
              <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>{t.account.securityTitle}</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {t.account.securitySubtitle}
            </p>
          </div>
          <Badge tone={user?.emailVerified ? 'free' : 'neutral'} size="sm">
            {user?.emailVerified ? t.account.verifiedBadge : t.account.unverifiedBadge}
          </Badge>
        </div>

        {securityError ? (
          <p className="text-xs text-red-600 dark:text-red-400">{securityError}</p>
        ) : null}

        {!user?.emailVerified ? (
          <div className="flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950 sm:flex-row sm:items-center sm:justify-between dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <div className="flex items-start gap-2">
              <MailWarning className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {emailConfigured
                  ? locale === 'vi'
                    ? 'Email của bạn chưa được xác minh.'
                    : 'Your email address has not been verified yet.'
                  : t.account.emailNotConfiguredBody}
              </span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={resending}
              onClick={handleResendVerification}
            >
              {t.account.resendVerification}
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {locale === 'vi'
                ? `Email ${user.email} đã được xác minh.`
                : `Email ${user.email} is verified.`}
            </span>
          </div>
        )}

        <form
          onSubmit={handleSubmit(onPasswordSubmit)}
          noValidate
          className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {t.account.changePasswordAction}
          </h3>
          {pwError ? (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50/80 px-3 py-2 text-xs text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200"
            >
              {pwError}
            </p>
          ) : null}
          {pwSuccess ? (
            <p
              role="status"
              className="rounded-lg border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"
            >
              {pwSuccess}
            </p>
          ) : null}
          <Input
            type="password"
            autoComplete="current-password"
            label={t.account.currentPassword}
            error={errors.currentPassword?.message}
            {...register('currentPassword')}
          />
          <Input
            type="password"
            autoComplete="new-password"
            label={t.account.newPassword}
            helper={formatPasswordHint(locale)}
            error={errors.newPassword?.message}
            {...register('newPassword')}
          />
          <Input
            type="password"
            autoComplete="new-password"
            label={t.account.confirmPassword}
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
          <Button type="submit" disabled={pwSubmitting}>
            {pwSubmitting ? t.common.loading : t.account.changePasswordAction}
          </Button>
        </form>

        {security ? (
          <div className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {locale === 'vi'
                  ? `Phiên đang hoạt động (${security.activeSessionsCount})`
                  : `Active sessions (${security.activeSessionsCount})`}
              </h3>
              <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs dark:divide-slate-800 dark:border-slate-800">
                {security.sessions.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {s.userAgent || (locale === 'vi' ? 'Thiết bị không xác định' : 'Unknown device')}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {s.ipAddress || '—'} · {new Date(s.lastSeenAt).toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US')}
                      </p>
                    </div>
                    {s.isCurrent ? (
                      <Badge tone="info" size="sm">
                        {locale === 'vi' ? 'Hiện tại' : 'Current'}
                      </Badge>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>

            {security.recentEvents.length > 0 ? (
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {locale === 'vi' ? 'Sự kiện bảo mật gần đây' : 'Recent security events'}
                </h3>
                <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs dark:divide-slate-800 dark:border-slate-800">
                  {security.recentEvents.slice(0, 6).map((evt, idx) => (
                    <li key={`${evt.action}-${evt.createdAt}-${idx}`} className="flex items-center justify-between gap-2 px-3 py-2">
                      <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                        {evt.action}
                      </span>
                      <span className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                        {new Date(evt.createdAt).toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US')}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </AccountLayout>
  );
}

export function SubscriptionPage() {
  const { locale, t, localePath } = useApp();
  const { user } = useAuth();

  return (
    <AccountLayout
      active="subscription"
      title={t.account.subscriptionTitle}
      subtitle={t.account.subscriptionSubtitle}
    >
      <div className="tn-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {locale === 'vi' ? 'Gói dịch vụ hiện tại' : 'Current plan tier'}
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {user?.subscription?.planName?.[locale] ?? (user?.planTier?.toUpperCase() || 'Free')}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {locale === 'vi'
                ? `Trạng thái: ${user?.subscription?.status ?? 'active'}. Hệ thống thanh toán và hóa đơn chưa kích hoạt ở Phase 2.2.`
                : `Status: ${user?.subscription?.status ?? 'active'}. Billing checkout and invoicing are not active yet.`}
            </p>
          </div>
          <AppLink
            href={localePath('pricing')}
            className={buttonClassName({ variant: 'secondary', size: 'md' })}
          >
            {locale === 'vi' ? 'Xem định hướng gói' : 'View plan overview'}
          </AppLink>
        </div>
      </div>
    </AccountLayout>
  );
}
