import { useEffect, useState, type FormEvent } from 'react';
import { useApp } from '../../hooks/useAppContext';
import { useAuth } from '../../hooks/useAuth';
import { formatAuthError } from '../../lib/authErrors';
import type { Locale, ThemeMode } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import type { AdminSeoConfig, AdminSystemConfig } from './types';

export function AdminSeoSection({ locale }: { locale: Locale }) {
  const { pushToast } = useApp();
  const { apiFetch } = useAuth();
  const isVi = locale === 'vi';

  const [seo, setSeo] = useState<AdminSeoConfig | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void apiFetch<{ seo: AdminSeoConfig }>('/api/v1/admin/seo').then((res) => {
      if (res.ok && res.data) setSeo(res.data.seo);
      else setError(formatAuthError(locale, res.error?.code, res.error?.message));
    });
  }, [apiFetch, locale]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!seo) return;
    setSaving(true);
    const res = await apiFetch<{ seo: AdminSeoConfig }>('/api/v1/admin/seo', {
      method: 'PATCH',
      body: JSON.stringify(seo),
    });
    setSaving(false);
    if (res.ok && res.data) {
      setSeo(res.data.seo);
      pushToast({ title: isVi ? 'Đã lưu cấu hình SEO' : 'SEO settings saved', tone: 'success' });
    } else {
      pushToast({ title: formatAuthError(locale, res.error?.code, res.error?.message), tone: 'error' });
    }
  };

  if (error) {
    return (
      <div role="alert" className="rounded-lg border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
        {error}
      </div>
    );
  }
  if (!seo) {
    return <div className="tn-surface p-6 text-sm text-slate-500">{isVi ? 'Đang tải...' : 'Loading...'}</div>;
  }

  return (
    <form onSubmit={handleSave} className="tn-surface max-w-3xl space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          {isVi ? 'Quản lý SEO' : 'SEO management'}
        </h2>
        <Badge tone="neutral" size="sm">/thuybgt: noindex</Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          required
          label="Meta Title (VI)"
          value={seo.metaTitleVi}
          onChange={(e) => setSeo({ ...seo, metaTitleVi: e.target.value })}
        />
        <Input
          required
          label="Meta Title (EN)"
          value={seo.metaTitleEn}
          onChange={(e) => setSeo({ ...seo, metaTitleEn: e.target.value })}
        />
        <Input
          required
          label="Meta Description (VI)"
          value={seo.metaDescriptionVi}
          onChange={(e) => setSeo({ ...seo, metaDescriptionVi: e.target.value })}
        />
        <Input
          required
          label="Meta Description (EN)"
          value={seo.metaDescriptionEn}
          onChange={(e) => setSeo({ ...seo, metaDescriptionEn: e.target.value })}
        />
        <Input
          label="Canonical Base URL"
          placeholder="https://toolnova.example"
          value={seo.canonicalBaseUrl}
          onChange={(e) => setSeo({ ...seo, canonicalBaseUrl: e.target.value })}
        />
        <Input
          label="Open Graph Default Image URL"
          placeholder="https://..."
          value={seo.ogDefaultImageUrl ?? ''}
          onChange={(e) => setSeo({ ...seo, ogDefaultImageUrl: e.target.value })}
        />
      </div>

      <div className="flex flex-wrap gap-6 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            className="tn-checkbox"
            checked={seo.sitemapEnabled}
            onChange={(e) => setSeo({ ...seo, sitemapEnabled: e.target.checked })}
          />
          {isVi ? 'Bật sitemap.xml' : 'Enable sitemap.xml'}
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            className="tn-checkbox"
            checked={seo.robotsAllowIndex}
            onChange={(e) => setSeo({ ...seo, robotsAllowIndex: e.target.checked })}
          />
          {isVi ? 'Cho phép index công khai (trừ /thuybgt)' : 'Allow public indexing (excludes /thuybgt)'}
        </label>
      </div>

      <Button type="submit" disabled={saving}>
        {saving ? (isVi ? 'Đang lưu...' : 'Saving...') : isVi ? 'Lưu cấu hình SEO' : 'Save SEO settings'}
      </Button>
    </form>
  );
}

export function AdminSystemSettingsSection({
  locale,
  isSuperAdmin,
}: {
  locale: Locale;
  isSuperAdmin: boolean;
}) {
  const { pushToast } = useApp();
  const { apiFetch } = useAuth();
  const isVi = locale === 'vi';

  const [config, setConfig] = useState<AdminSystemConfig | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isSuperAdmin) {
      setError(
        isVi
          ? 'Chỉ tài khoản super_admin mới có quyền xem và chỉnh sửa cài đặt hệ thống.'
          : 'Only super_admin accounts can view and modify system settings.',
      );
      return;
    }
    void apiFetch<{ config: AdminSystemConfig }>('/api/v1/admin/settings').then((res) => {
      if (res.ok && res.data) setConfig(res.data.config);
      else setError(formatAuthError(locale, res.error?.code, res.error?.message));
    });
  }, [apiFetch, isSuperAdmin, isVi, locale]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!config) return;
    setSaving(true);
    const res = await apiFetch<{ config: AdminSystemConfig }>('/api/v1/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(config),
    });
    setSaving(false);
    if (res.ok && res.data) {
      setConfig(res.data.config);
      pushToast({ title: isVi ? 'Đã lưu cài đặt hệ thống' : 'System settings saved', tone: 'success' });
    } else {
      pushToast({ title: formatAuthError(locale, res.error?.code, res.error?.message), tone: 'error' });
    }
  };

  if (error) {
    return (
      <div role="alert" className="rounded-lg border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
        {error}
      </div>
    );
  }
  if (!config) {
    return <div className="tn-surface p-6 text-sm text-slate-500">{isVi ? 'Đang tải...' : 'Loading...'}</div>;
  }

  return (
    <form onSubmit={handleSave} className="tn-surface max-w-3xl space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          {isVi ? 'Cài đặt hệ thống' : 'System settings'}
        </h2>
        <Badge tone="pro" size="sm">super_admin</Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          required
          label={isVi ? 'Tên thương hiệu' : 'Brand name'}
          value={config.brandName}
          onChange={(e) => setConfig({ ...config, brandName: e.target.value })}
        />
        <Input
          required
          type="email"
          label={isVi ? 'Email hỗ trợ' : 'Support email'}
          value={config.supportEmail}
          onChange={(e) => setConfig({ ...config, supportEmail: e.target.value })}
        />
        <Input
          label="Tagline (VI)"
          value={config.taglineVi}
          onChange={(e) => setConfig({ ...config, taglineVi: e.target.value })}
        />
        <Input
          label="Tagline (EN)"
          value={config.taglineEn}
          onChange={(e) => setConfig({ ...config, taglineEn: e.target.value })}
        />
        <Input
          label={isVi ? 'Logo URL (metadata)' : 'Logo URL (metadata)'}
          value={config.logoUrl ?? ''}
          onChange={(e) => setConfig({ ...config, logoUrl: e.target.value })}
        />
        <Select
          label={isVi ? 'Ngôn ngữ mặc định' : 'Default language'}
          value={config.defaultLocale}
          onChange={(e) => setConfig({ ...config, defaultLocale: e.target.value as Locale })}
        >
          <option value="vi">Tiếng Việt</option>
          <option value="en">English</option>
        </Select>
        <Select
          label={isVi ? 'Giao diện mặc định' : 'Default theme'}
          value={config.defaultTheme}
          onChange={(e) => setConfig({ ...config, defaultTheme: e.target.value as ThemeMode })}
        >
          <option value="system">System</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </Select>
        <Input
          type="number"
          min={0}
          label={isVi ? 'Hạn mức Free / ngày' : 'Free daily quota'}
          value={config.freeDailyQuota}
          onChange={(e) => setConfig({ ...config, freeDailyQuota: Number(e.target.value) })}
        />
        <Input
          type="number"
          min={0}
          label={isVi ? 'Hạn mức Pro / ngày' : 'Pro daily quota'}
          value={config.proDailyQuota}
          onChange={(e) => setConfig({ ...config, proDailyQuota: Number(e.target.value) })}
        />
      </div>

      <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
        <input
          type="checkbox"
          className="tn-checkbox"
          checked={config.maintenanceMode}
          onChange={(e) => setConfig({ ...config, maintenanceMode: e.target.checked })}
        />
        {isVi ? 'Bật chế độ bảo trì' : 'Enable maintenance mode'}
      </label>

      <div className="pt-1">
        <Button type="submit" disabled={saving}>
          {saving ? (isVi ? 'Đang lưu...' : 'Saving...') : isVi ? 'Lưu cài đặt' : 'Save settings'}
        </Button>
      </div>
    </form>
  );
}
