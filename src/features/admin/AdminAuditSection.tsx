import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { formatAuthError } from '../../lib/authErrors';
import type { Locale } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import type { AdminAuditLogRow, PaginationMeta } from './types';

export function AdminAuditSection({ locale }: { locale: Locale }) {
  const { apiFetch } = useAuth();
  const isVi = locale === 'vi';

  const [logs, setLogs] = useState<AdminAuditLogRow[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminAuditLogRow | null>(null);

  const loadLogs = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (q.trim()) params.set('q', q.trim());
      if (statusFilter) params.set('status', statusFilter);

      const res = await apiFetch<{ logs: AdminAuditLogRow[]; pagination: PaginationMeta }>(
        `/api/v1/admin/audit?${params.toString()}`,
      );
      if (res.ok && res.data) {
        setLogs(res.data.logs);
        setPagination(res.data.pagination);
      } else {
        setError(formatAuthError(locale, res.error?.code, res.error?.message));
      }
      setLoading(false);
    },
    [apiFetch, locale, q, statusFilter],
  );

  useEffect(() => {
    void loadLogs(1);
  }, [loadLogs]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          {isVi ? 'Nhật ký hệ thống (Audit Log)' : 'Audit log'}
        </h2>
        <Badge tone="neutral" size="sm">
          {pagination.total} {isVi ? 'bản ghi' : 'events'}
        </Badge>
      </div>

      <div className="tn-surface flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={
              isVi ? 'Tìm theo hành động, email hoặc đối tượng...' : 'Filter by action, email, or entity...'
            }
            className="tn-input h-9 pl-9 text-sm"
          />
        </div>
        <select
          aria-label={isVi ? 'Lọc kết quả' : 'Filter status'}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="tn-input h-9 w-auto min-w-[8rem] py-0 text-xs"
        >
          <option value="">{isVi ? 'Mọi kết quả' : 'All statuses'}</option>
          <option value="success">success</option>
          <option value="failure">failure</option>
          <option value="denied">denied</option>
        </select>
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
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">{isVi ? 'Thời gian' : 'Time'}</th>
              <th className="px-4 py-3 font-medium">{isVi ? 'Người thực hiện' : 'Actor'}</th>
              <th className="px-4 py-3 font-medium">{isVi ? 'Hành động' : 'Action'}</th>
              <th className="px-4 py-3 font-medium">{isVi ? 'Đối tượng' : 'Entity'}</th>
              <th className="px-4 py-3 font-medium">IP</th>
              <th className="px-4 py-3 text-right font-medium">{isVi ? 'Chi tiết' : 'Detail'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-sm text-slate-500">
                  {isVi ? 'Đang tải...' : 'Loading...'}
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-sm text-slate-500">
                  {isVi ? 'Chưa có nhật ký nào.' : 'No audit logs yet.'}
                </td>
              </tr>
            ) : (
              logs.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {new Date(row.createdAt).toLocaleString(isVi ? 'vi-VN' : 'en-US')}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="font-mono text-slate-800 dark:text-slate-200">
                      {row.actorEmail || 'system'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs text-slate-900 dark:text-white">
                      {row.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                    {row.entityType}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                    {row.ipAddress || '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="secondary" onClick={() => setSelected(row)}>
                      {isVi ? 'Xem' : 'View'}
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination.totalPages > 1 ? (
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <span>
            {isVi ? 'Trang' : 'Page'} {pagination.page} / {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={pagination.page <= 1}
              onClick={() => void loadLogs(pagination.page - 1)}
            >
              {isVi ? 'Trước' : 'Prev'}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => void loadLogs(pagination.page + 1)}
            >
              {isVi ? 'Sau' : 'Next'}
            </Button>
          </div>
        </div>
      ) : null}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={isVi ? 'Chi tiết nhật ký (đã lọc secret)' : 'Sanitized audit entry'}
        closeLabel={isVi ? 'Đóng' : 'Close'}
      >
        {selected ? (
          <div className="space-y-3 text-xs">
            <p className="font-mono text-slate-800 dark:text-slate-200">
              {selected.action} · {selected.status}
            </p>
            <pre className="max-h-72 overflow-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] text-slate-100">
              {JSON.stringify(selected.changes, null, 2)}
            </pre>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
