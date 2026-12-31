import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../hooks/useAppContext';
import { useAuth } from '../../hooks/useAuth';
import { formatAuthError } from '../../lib/authErrors';
import type { Locale } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import type { AdminBlogPostRecord, PaginationMeta } from './types';

interface BlogFormState {
  id?: string;
  slug: string;
  locale: Locale;
  title: string;
  excerpt: string;
  contentMarkdown: string;
  status: 'draft' | 'scheduled' | 'published' | 'archived';
  scheduledAt: string;
  coverImageUrl: string;
  metaTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  isIndexable: boolean;
}

export function AdminBlogSection({ locale }: { locale: Locale }) {
  const { pushToast } = useApp();
  const { apiFetch } = useAuth();
  const isVi = locale === 'vi';

  const [posts, setPosts] = useState<AdminBlogPostRecord[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<BlogFormState | null>(null);
  const [saving, setSaving] = useState(false);

  const loadPosts = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (statusFilter) params.set('status', statusFilter);
      const res = await apiFetch<{ posts: AdminBlogPostRecord[]; pagination: PaginationMeta }>(
        `/api/v1/admin/blog?${params.toString()}`,
      );
      if (res.ok && res.data) {
        setPosts(res.data.posts);
        setPagination(res.data.pagination);
      } else {
        setError(formatAuthError(locale, res.error?.code, res.error?.message));
      }
      setLoading(false);
    },
    [apiFetch, locale, statusFilter],
  );

  useEffect(() => {
    void loadPosts(1);
  }, [loadPosts]);

  const openNew = () => {
    setForm({
      slug: '',
      locale,
      title: '',
      excerpt: '',
      contentMarkdown: '',
      status: 'draft',
      scheduledAt: '',
      coverImageUrl: '',
      metaTitle: '',
      metaDescription: '',
      canonicalUrl: '',
      isIndexable: true,
    });
    setModalOpen(true);
  };

  const openEdit = (post: AdminBlogPostRecord) => {
    setForm({
      id: post.id,
      slug: post.slug,
      locale: post.locale,
      title: post.title,
      excerpt: post.excerpt,
      contentMarkdown: post.contentMarkdown,
      status: post.status,
      scheduledAt: post.scheduledAt ? post.scheduledAt.slice(0, 16) : '',
      coverImageUrl: post.coverImageUrl ?? '',
      metaTitle: post.metaTitle ?? '',
      metaDescription: post.metaDescription ?? '',
      canonicalUrl: post.canonicalUrl ?? '',
      isIndexable: post.isIndexable,
    });
    setModalOpen(true);
  };

  const submitPost = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    const payload = {
      slug: form.slug.trim(),
      locale: form.locale,
      title: form.title.trim(),
      excerpt: form.excerpt.trim(),
      contentMarkdown: form.contentMarkdown.trim(),
      status: form.status,
      scheduledAt:
        form.status === 'scheduled' && form.scheduledAt
          ? new Date(form.scheduledAt).toISOString()
          : null,
      coverImageUrl: form.coverImageUrl.trim(),
      metaTitle: form.metaTitle.trim(),
      metaDescription: form.metaDescription.trim(),
      canonicalUrl: form.canonicalUrl.trim(),
      isIndexable: form.isIndexable,
    };

    const res = form.id
      ? await apiFetch(`/api/v1/admin/blog/${form.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      : await apiFetch('/api/v1/admin/blog', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
    setSaving(false);
    if (!res.ok) {
      pushToast({ title: formatAuthError(locale, res.error?.code, res.error?.message), tone: 'error' });
      return;
    }
    setModalOpen(false);
    pushToast({ title: isVi ? 'Đã lưu bài viết' : 'Article saved', tone: 'success' });
    void loadPosts(pagination.page);
  };

  const handleDelete = async (id: string) => {
    const res = await apiFetch(`/api/v1/admin/blog/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== id));
      pushToast({ title: isVi ? 'Đã lưu trữ bài viết' : 'Article archived', tone: 'info' });
    } else {
      pushToast({ title: formatAuthError(locale, res.error?.code, res.error?.message), tone: 'error' });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Blog CMS</h2>
          <select
            aria-label={isVi ? 'Lọc trạng thái' : 'Filter status'}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="tn-input h-8 w-auto py-0 text-xs"
          >
            <option value="">{isVi ? 'Tất cả' : 'All'}</option>
            <option value="draft">draft</option>
            <option value="scheduled">scheduled</option>
            <option value="published">published</option>
            <option value="archived">archived</option>
          </select>
        </div>
        <Button size="sm" onClick={openNew}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{isVi ? 'Viết bài mới' : 'New article'}</span>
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

      <div className="tn-surface overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">{isVi ? 'Bài viết' : 'Article'}</th>
              <th className="px-4 py-3 font-medium">{isVi ? 'Ngôn ngữ' : 'Locale'}</th>
              <th className="px-4 py-3 font-medium">{isVi ? 'Trạng thái' : 'Status'}</th>
              <th className="px-4 py-3 font-medium">SEO</th>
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
            ) : posts.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                  {isVi ? 'Chưa có bài viết nào.' : 'No articles yet.'}
                </td>
              </tr>
            ) : (
              posts.map((post) => (
                <tr key={post.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900 dark:text-slate-100">{post.title}</p>
                    <p className="font-mono text-xs text-slate-500">{post.slug}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs uppercase">{post.locale}</td>
                  <td className="px-4 py-3">
                    <Badge
                      tone={
                        post.status === 'published'
                          ? 'free'
                          : post.status === 'scheduled'
                            ? 'info'
                            : 'neutral'
                      }
                      size="sm"
                    >
                      {post.status}
                    </Badge>
                    {post.status === 'scheduled' && post.scheduledAt ? (
                      <p className="mt-1 text-[11px] text-slate-500">
                        {new Date(post.scheduledAt).toLocaleString(isVi ? 'vi-VN' : 'en-US')}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {post.isIndexable ? 'index' : 'noindex'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button size="sm" variant="secondary" onClick={() => openEdit(post)}>
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void handleDelete(post.id)}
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form?.id ? (isVi ? 'Sửa bài viết' : 'Edit article') : isVi ? 'Bài viết mới' : 'New article'}
        closeLabel={isVi ? 'Đóng' : 'Close'}
      >
        {form ? (
          <form onSubmit={submitPost} className="max-h-[72vh] space-y-3.5 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                required
                label="Slug"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
              />
              <Select
                label={isVi ? 'Ngôn ngữ' : 'Locale'}
                value={form.locale}
                onChange={(e) => setForm({ ...form, locale: e.target.value as Locale })}
              >
                <option value="vi">VI</option>
                <option value="en">EN</option>
              </Select>
              <Select
                label={isVi ? 'Trạng thái' : 'Status'}
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as BlogFormState['status'] })
                }
              >
                <option value="draft">draft</option>
                <option value="scheduled">scheduled</option>
                <option value="published">published</option>
                <option value="archived">archived</option>
              </Select>
              {form.status === 'scheduled' ? (
                <Input
                  required
                  type="datetime-local"
                  label={isVi ? 'Thời gian xuất bản' : 'Publish at'}
                  value={form.scheduledAt}
                  onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
                />
              ) : null}
            </div>

            <Input
              required
              label={isVi ? 'Tiêu đề' : 'Title'}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            <Input
              required
              label={isVi ? 'Tóm tắt' : 'Excerpt'}
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
            />
            <Textarea
              required
              label="Markdown"
              value={form.contentMarkdown}
              onChange={(e) => setForm({ ...form, contentMarkdown: e.target.value })}
            />
            <Input
              label={isVi ? 'URL ảnh đại diện (chỉ metadata)' : 'Cover image URL (metadata only)'}
              helper={
                isVi
                  ? 'Chưa hỗ trợ upload/xử lý tệp ảnh trong giai đoạn này.'
                  : 'File upload/processing is not enabled in this phase.'
              }
              value={form.coverImageUrl}
              onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })}
            />
            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 dark:border-slate-800">
              <Input
                label="SEO Title"
                value={form.metaTitle}
                onChange={(e) => setForm({ ...form, metaTitle: e.target.value })}
              />
              <Input
                label="Canonical URL"
                value={form.canonicalUrl}
                onChange={(e) => setForm({ ...form, canonicalUrl: e.target.value })}
              />
            </div>
            <Input
              label="SEO Meta Description"
              value={form.metaDescription}
              onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
            />
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                className="tn-checkbox"
                checked={form.isIndexable}
                onChange={(e) => setForm({ ...form, isIndexable: e.target.checked })}
              />
              {isVi ? 'Cho phép công cụ tìm kiếm lập chỉ mục (index)' : 'Allow search indexing'}
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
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
