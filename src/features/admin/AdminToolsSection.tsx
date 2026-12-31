import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Star, Trash2, TrendingUp } from 'lucide-react';
import { useApp } from '../../hooks/useAppContext';
import { useAuth } from '../../hooks/useAuth';
import { formatAuthError } from '../../lib/authErrors';
import type { Locale, ToolStatus, ToolTier } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import type { AdminCategoryRecord, AdminToolRecord } from './types';

interface ToolFormState {
  id?: string;
  categoryId: string;
  slug: string;
  iconName: string;
  tier: ToolTier;
  status: ToolStatus;
  isFeatured: boolean;
  isPopular: boolean;
  freeDailyLimit: string;
  proDailyLimit: string;
  titleVi: string;
  shortVi: string;
  overviewVi: string;
  titleEn: string;
  shortEn: string;
  overviewEn: string;
}

interface CategoryFormState {
  id?: string;
  slug: string;
  iconName: string;
  nameVi: string;
  nameEn: string;
  descriptionVi: string;
  descriptionEn: string;
  sortOrder: string;
  isActive: boolean;
}

export function AdminToolsSection({ locale }: { locale: Locale }) {
  const { pushToast } = useApp();
  const { apiFetch } = useAuth();
  const isVi = locale === 'vi';

  const [tab, setTab] = useState<'tools' | 'categories'>('tools');
  const [tools, setTools] = useState<AdminToolRecord[]>([]);
  const [categories, setCategories] = useState<AdminCategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [toolModalOpen, setToolModalOpen] = useState(false);
  const [toolForm, setToolForm] = useState<ToolFormState | null>(null);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catForm, setCatForm] = useState<CategoryFormState | null>(null);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [toolsRes, catsRes] = await Promise.all([
      apiFetch<{ tools: AdminToolRecord[] }>('/api/v1/admin/tools'),
      apiFetch<{ categories: AdminCategoryRecord[] }>('/api/v1/admin/categories'),
    ]);
    if (toolsRes.ok && toolsRes.data) setTools(toolsRes.data.tools);
    else setError(formatAuthError(locale, toolsRes.error?.code, toolsRes.error?.message));
    if (catsRes.ok && catsRes.data) setCategories(catsRes.data.categories);
    setLoading(false);
  }, [apiFetch, locale]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openNewTool = () => {
    setToolForm({
      categoryId: categories[0]?.id ?? '',
      slug: '',
      iconName: 'Wrench',
      tier: 'free',
      status: 'active',
      isFeatured: false,
      isPopular: false,
      freeDailyLimit: '20',
      proDailyLimit: '500',
      titleVi: '',
      shortVi: '',
      overviewVi: '',
      titleEn: '',
      shortEn: '',
      overviewEn: '',
    });
    setToolModalOpen(true);
  };

  const openEditTool = (tool: AdminToolRecord) => {
    setToolForm({
      id: tool.id,
      categoryId: tool.categoryId,
      slug: tool.slug,
      iconName: tool.iconName,
      tier: tool.tier,
      status: tool.status,
      isFeatured: tool.isFeatured,
      isPopular: tool.isPopular,
      freeDailyLimit: tool.freeDailyLimit === null ? '' : String(tool.freeDailyLimit),
      proDailyLimit: tool.proDailyLimit === null ? '' : String(tool.proDailyLimit),
      titleVi: tool.translations.vi.title,
      shortVi: tool.translations.vi.shortDescription,
      overviewVi: tool.translations.vi.overview,
      titleEn: tool.translations.en.title,
      shortEn: tool.translations.en.shortDescription,
      overviewEn: tool.translations.en.overview,
    });
    setToolModalOpen(true);
  };

  const submitTool = async (e: FormEvent) => {
    e.preventDefault();
    if (!toolForm) return;
    setSaving(true);
    const payload = {
      categoryId: toolForm.categoryId,
      slug: toolForm.slug.trim(),
      iconName: toolForm.iconName.trim() || 'Wrench',
      tier: toolForm.tier,
      status: toolForm.status,
      isFeatured: toolForm.isFeatured,
      isPopular: toolForm.isPopular,
      freeDailyLimit: toolForm.freeDailyLimit.trim() === '' ? null : Number(toolForm.freeDailyLimit),
      proDailyLimit: toolForm.proDailyLimit.trim() === '' ? null : Number(toolForm.proDailyLimit),
      translations: [
        {
          locale: 'vi' as const,
          title: toolForm.titleVi.trim(),
          shortDescription: toolForm.shortVi.trim(),
          overview: toolForm.overviewVi.trim(),
          keywords: [],
          capabilities: [],
        },
        {
          locale: 'en' as const,
          title: toolForm.titleEn.trim(),
          shortDescription: toolForm.shortEn.trim(),
          overview: toolForm.overviewEn.trim(),
          keywords: [],
          capabilities: [],
        },
      ],
    };
    const res = toolForm.id
      ? await apiFetch<{ tool: AdminToolRecord }>(`/api/v1/admin/tools/${toolForm.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      : await apiFetch<{ tool: AdminToolRecord }>('/api/v1/admin/tools', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
    setSaving(false);
    if (!res.ok) {
      pushToast({ title: formatAuthError(locale, res.error?.code, res.error?.message), tone: 'error' });
      return;
    }
    setToolModalOpen(false);
    pushToast({ title: isVi ? 'Đã lưu công cụ' : 'Tool saved', tone: 'success' });
    void loadAll();
  };

  const quickToggleTool = async (tool: AdminToolRecord, patch: Record<string, unknown>) => {
    const res = await apiFetch<{ tool: AdminToolRecord }>(`/api/v1/admin/tools/${tool.id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (res.ok && res.data) {
      setTools((prev) => prev.map((t) => (t.id === tool.id ? res.data!.tool : t)));
    } else {
      pushToast({ title: formatAuthError(locale, res.error?.code, res.error?.message), tone: 'error' });
    }
  };

  const handleDeleteTool = async (tool: AdminToolRecord) => {
    const res = await apiFetch(`/api/v1/admin/tools/${tool.id}`, { method: 'DELETE' });
    if (res.ok) {
      setTools((prev) => prev.filter((t) => t.id !== tool.id));
      pushToast({ title: isVi ? 'Đã xóa mềm công cụ' : 'Tool archived', tone: 'info' });
    } else {
      pushToast({ title: formatAuthError(locale, res.error?.code, res.error?.message), tone: 'error' });
    }
  };

  const openNewCategory = () => {
    setCatForm({
      slug: '',
      iconName: 'Boxes',
      nameVi: '',
      nameEn: '',
      descriptionVi: '',
      descriptionEn: '',
      sortOrder: '0',
      isActive: true,
    });
    setCatModalOpen(true);
  };

  const openEditCategory = (cat: AdminCategoryRecord) => {
    setCatForm({
      id: cat.id,
      slug: cat.slug,
      iconName: cat.iconName,
      nameVi: cat.nameVi,
      nameEn: cat.nameEn,
      descriptionVi: cat.descriptionVi,
      descriptionEn: cat.descriptionEn,
      sortOrder: String(cat.sortOrder),
      isActive: cat.isActive,
    });
    setCatModalOpen(true);
  };

  const submitCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!catForm) return;
    setSaving(true);
    const payload = {
      slug: catForm.slug.trim(),
      iconName: catForm.iconName.trim() || 'Boxes',
      nameVi: catForm.nameVi.trim(),
      nameEn: catForm.nameEn.trim(),
      descriptionVi: catForm.descriptionVi.trim(),
      descriptionEn: catForm.descriptionEn.trim(),
      sortOrder: Number(catForm.sortOrder) || 0,
      isActive: catForm.isActive,
    };
    const res = catForm.id
      ? await apiFetch(`/api/v1/admin/categories/${catForm.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      : await apiFetch('/api/v1/admin/categories', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
    setSaving(false);
    if (!res.ok) {
      pushToast({ title: formatAuthError(locale, res.error?.code, res.error?.message), tone: 'error' });
      return;
    }
    setCatModalOpen(false);
    pushToast({ title: isVi ? 'Đã lưu danh mục' : 'Category saved', tone: 'success' });
    void loadAll();
  };

  const handleDeleteCategory = async (cat: AdminCategoryRecord) => {
    const res = await apiFetch(`/api/v1/admin/categories/${cat.id}`, { method: 'DELETE' });
    if (res.ok) {
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      pushToast({ title: isVi ? 'Đã xóa danh mục' : 'Category removed', tone: 'info' });
    } else {
      pushToast({ title: formatAuthError(locale, res.error?.code, res.error?.message), tone: 'error' });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setTab('tools')}
            className={`h-8 rounded-md px-3 text-xs font-medium transition-colors cursor-pointer ${
              tab === 'tools'
                ? 'bg-slate-900 text-white dark:bg-blue-600'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            {isVi ? `Công cụ (${tools.length})` : `Tools (${tools.length})`}
          </button>
          <button
            type="button"
            onClick={() => setTab('categories')}
            className={`h-8 rounded-md px-3 text-xs font-medium transition-colors cursor-pointer ${
              tab === 'categories'
                ? 'bg-slate-900 text-white dark:bg-blue-600'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            {isVi ? `Danh mục (${categories.length})` : `Categories (${categories.length})`}
          </button>
        </div>

        <Button
          size="sm"
          onClick={tab === 'tools' ? openNewTool : openNewCategory}
          disabled={tab === 'tools' && categories.length === 0}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>
            {tab === 'tools'
              ? isVi
                ? 'Thêm công cụ'
                : 'New tool'
              : isVi
                ? 'Thêm danh mục'
                : 'New category'}
          </span>
        </Button>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200"
        >
          {error}
        </div>
      ) : null}

      {tab === 'tools' ? (
        <div className="tn-surface overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">{isVi ? 'Công cụ' : 'Tool'}</th>
                <th className="px-4 py-3 font-medium">{isVi ? 'Gói / Giới hạn' : 'Tier / Limits'}</th>
                <th className="px-4 py-3 font-medium">{isVi ? 'Trạng thái' : 'Status'}</th>
                <th className="px-4 py-3 font-medium">{isVi ? 'Nổi bật' : 'Flags'}</th>
                <th className="px-4 py-3 text-right font-medium">{isVi ? 'Thao tác' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    {isVi ? 'Đang tải...' : 'Loading...'}
                  </td>
                </tr>
              ) : tools.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    {isVi ? 'Chưa có công cụ nào.' : 'No tools found.'}
                  </td>
                </tr>
              ) : (
                tools.map((tool) => (
                  <tr key={tool.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {(isVi ? tool.translations.vi.title : tool.translations.en.title) || tool.slug}
                      </p>
                      <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        {tool.slug} · {tool.categorySlug}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <Badge tone={tool.tier === 'pro' ? 'pro' : 'free'} size="sm">
                        {tool.tier}
                      </Badge>
                      <p className="mt-1 font-mono text-[11px] text-slate-500">
                        F: {tool.freeDailyLimit ?? '∞'} · P: {tool.proDailyLimit ?? '∞'}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Status for ${tool.slug}`}
                        value={tool.status}
                        onChange={(e) =>
                          void quickToggleTool(tool, { status: e.target.value as ToolStatus })
                        }
                        className="tn-input h-8 w-auto py-0 text-xs"
                      >
                        <option value="active">active</option>
                        <option value="planned">planned</option>
                        <option value="draft">draft</option>
                        <option value="maintenance">maintenance</option>
                        <option value="archived">archived</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void quickToggleTool(tool, { isFeatured: !tool.isFeatured })}
                          title="Featured"
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer ${
                            tool.isFeatured
                              ? 'border-amber-300 bg-amber-50 text-amber-600 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300'
                              : 'border-slate-200 text-slate-400 dark:border-slate-700'
                          }`}
                        >
                          <Star className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void quickToggleTool(tool, { isPopular: !tool.isPopular })}
                          title="Popular"
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer ${
                            tool.isPopular
                              ? 'border-blue-300 bg-blue-50 text-blue-600 dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-300'
                              : 'border-slate-200 text-slate-400 dark:border-slate-700'
                          }`}
                        >
                          <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button size="sm" variant="secondary" onClick={() => openEditTool(tool)}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void handleDeleteTool(tool)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="tn-surface overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">Slug</th>
                <th className="px-4 py-3 font-medium">VI / EN</th>
                <th className="px-4 py-3 font-medium">{isVi ? 'Số công cụ' : 'Tools'}</th>
                <th className="px-4 py-3 font-medium">{isVi ? 'Trạng thái' : 'Status'}</th>
                <th className="px-4 py-3 text-right font-medium">{isVi ? 'Thao tác' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                    {cat.slug}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900 dark:text-slate-100">{cat.nameVi}</p>
                    <p className="text-xs text-slate-500">{cat.nameEn}</p>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-700 dark:text-slate-300">
                    {cat.toolCount}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={cat.isActive ? 'free' : 'neutral'} size="sm">
                      {cat.isActive ? (isVi ? 'Bật' : 'Active') : isVi ? 'Ẩn' : 'Hidden'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button size="sm" variant="secondary" onClick={() => openEditCategory(cat)}>
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void handleDeleteCategory(cat)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={toolModalOpen}
        onClose={() => setToolModalOpen(false)}
        title={
          toolForm?.id
            ? isVi
              ? 'Chỉnh sửa công cụ (VI/EN)'
              : 'Edit tool (VI/EN)'
            : isVi
              ? 'Thêm công cụ mới'
              : 'Create tool'
        }
        closeLabel={isVi ? 'Đóng' : 'Close'}
      >
        {toolForm ? (
          <form onSubmit={submitTool} className="max-h-[72vh] space-y-3.5 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                required
                label="Slug"
                value={toolForm.slug}
                onChange={(e) => setToolForm({ ...toolForm, slug: e.target.value })}
                placeholder="json-formatter"
              />
              <Select
                label={isVi ? 'Danh mục' : 'Category'}
                value={toolForm.categoryId}
                onChange={(e) => setToolForm({ ...toolForm, categoryId: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isVi ? c.nameVi : c.nameEn}
                  </option>
                ))}
              </Select>
              <Select
                label={isVi ? 'Gói' : 'Tier'}
                value={toolForm.tier}
                onChange={(e) => setToolForm({ ...toolForm, tier: e.target.value as ToolTier })}
              >
                <option value="free">free</option>
                <option value="pro">pro</option>
              </Select>
              <Select
                label={isVi ? 'Trạng thái' : 'Status'}
                value={toolForm.status}
                onChange={(e) => setToolForm({ ...toolForm, status: e.target.value as ToolStatus })}
              >
                <option value="active">active</option>
                <option value="planned">planned</option>
                <option value="draft">draft</option>
                <option value="maintenance">maintenance</option>
                <option value="archived">archived</option>
              </Select>
              <Input
                type="number"
                min={0}
                label={isVi ? 'Giới hạn Free / ngày' : 'Free daily limit'}
                value={toolForm.freeDailyLimit}
                onChange={(e) => setToolForm({ ...toolForm, freeDailyLimit: e.target.value })}
              />
              <Input
                type="number"
                min={0}
                label={isVi ? 'Giới hạn Pro / ngày' : 'Pro daily limit'}
                value={toolForm.proDailyLimit}
                onChange={(e) => setToolForm({ ...toolForm, proDailyLimit: e.target.value })}
              />
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="tn-checkbox"
                  checked={toolForm.isFeatured}
                  onChange={(e) => setToolForm({ ...toolForm, isFeatured: e.target.checked })}
                />
                Featured
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="tn-checkbox"
                  checked={toolForm.isPopular}
                  onChange={(e) => setToolForm({ ...toolForm, isPopular: e.target.checked })}
                />
                Popular
              </label>
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
              <p className="text-xs font-semibold uppercase text-slate-500">Tiếng Việt (VI)</p>
              <Input
                required
                label="Tiêu đề VI"
                value={toolForm.titleVi}
                onChange={(e) => setToolForm({ ...toolForm, titleVi: e.target.value })}
              />
              <Input
                required
                label="Mô tả ngắn VI"
                value={toolForm.shortVi}
                onChange={(e) => setToolForm({ ...toolForm, shortVi: e.target.value })}
              />
              <Textarea
                required
                label="Tổng quan VI"
                value={toolForm.overviewVi}
                onChange={(e) => setToolForm({ ...toolForm, overviewVi: e.target.value })}
              />
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
              <p className="text-xs font-semibold uppercase text-slate-500">English (EN)</p>
              <Input
                required
                label="Title EN"
                value={toolForm.titleEn}
                onChange={(e) => setToolForm({ ...toolForm, titleEn: e.target.value })}
              />
              <Input
                required
                label="Short description EN"
                value={toolForm.shortEn}
                onChange={(e) => setToolForm({ ...toolForm, shortEn: e.target.value })}
              />
              <Textarea
                required
                label="Overview EN"
                value={toolForm.overviewEn}
                onChange={(e) => setToolForm({ ...toolForm, overviewEn: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setToolModalOpen(false)}>
                {isVi ? 'Hủy' : 'Cancel'}
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (isVi ? 'Đang lưu...' : 'Saving...') : isVi ? 'Lưu' : 'Save'}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={
          catForm?.id
            ? isVi
              ? 'Chỉnh sửa danh mục'
              : 'Edit category'
            : isVi
              ? 'Thêm danh mục'
              : 'Create category'
        }
        closeLabel={isVi ? 'Đóng' : 'Close'}
      >
        {catForm ? (
          <form onSubmit={submitCategory} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                required
                label="Slug"
                value={catForm.slug}
                onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
              />
              <Input
                label="Sort order"
                type="number"
                value={catForm.sortOrder}
                onChange={(e) => setCatForm({ ...catForm, sortOrder: e.target.value })}
              />
              <Input
                required
                label="Tên VI"
                value={catForm.nameVi}
                onChange={(e) => setCatForm({ ...catForm, nameVi: e.target.value })}
              />
              <Input
                required
                label="Name EN"
                value={catForm.nameEn}
                onChange={(e) => setCatForm({ ...catForm, nameEn: e.target.value })}
              />
            </div>
            <Textarea
              required
              label="Mô tả VI"
              value={catForm.descriptionVi}
              onChange={(e) => setCatForm({ ...catForm, descriptionVi: e.target.value })}
            />
            <Textarea
              required
              label="Description EN"
              value={catForm.descriptionEn}
              onChange={(e) => setCatForm({ ...catForm, descriptionEn: e.target.value })}
            />
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                className="tn-checkbox"
                checked={catForm.isActive}
                onChange={(e) => setCatForm({ ...catForm, isActive: e.target.checked })}
              />
              {isVi ? 'Hiển thị danh mục' : 'Active'}
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setCatModalOpen(false)}>
                {isVi ? 'Hủy' : 'Cancel'}
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (isVi ? 'Đang lưu...' : 'Saving...') : isVi ? 'Lưu' : 'Save'}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
