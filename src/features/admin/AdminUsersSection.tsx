import { useCallback, useEffect, useState } from 'react';
import { Eye, Lock, Search, Unlock } from 'lucide-react';
import { useApp } from '../../hooks/useAppContext';
import { useAuth } from '../../hooks/useAuth';
import { formatAuthError } from '../../lib/authErrors';
import type { AdminUserSummary, Locale, RoleCode } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import type { AdminUserDetail, PaginationMeta } from './types';

export function AdminUsersSection({
  locale,
  isSuperAdmin,
  currentUserId,
}: {
  locale: Locale;
  isSuperAdmin: boolean;
  currentUserId: string | undefined;
}) {
  const { pushToast } = useApp();
  const { apiFetch } = useAuth();
  const isVi = locale === 'vi';

  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AdminUserDetail | null>(null);

  const loadUsers = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (query.trim()) params.set('q', query.trim());
      if (roleFilter) params.set('role', roleFilter);
      if (statusFilter) params.set('status', statusFilter);

      const res = await apiFetch<{ users: AdminUserSummary[]; pagination: PaginationMeta }>(
        `/api/v1/admin/users?${params.toString()}`,
      );
      if (res.ok && res.data) {
        setUsers(res.data.users);
        setPagination(res.data.pagination);
      } else {
        setError(formatAuthError(locale, res.error?.code, res.error?.message));
      }
      setLoading(false);
    },
    [apiFetch, locale, query, roleFilter, statusFilter],
  );

  useEffect(() => {
    void loadUsers(1);
  }, [loadUsers]);

  const handleOpenDetail = async (id: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setSelectedUser(null);
    const res = await apiFetch<{ user: AdminUserDetail }>(`/api/v1/admin/users/${id}`);
    if (res.ok && res.data) {
      setSelectedUser(res.data.user);
    } else {
      pushToast({
        title: formatAuthError(locale, res.error?.code, res.error?.message),
        tone: 'error',
      });
      setDetailOpen(false);
    }
    setDetailLoading(false);
  };

  const handleRoleChange = async (id: string, role: RoleCode) => {
    if (!isSuperAdmin) return;
    setBusyId(id);
    const res = await apiFetch<{ user: AdminUserSummary }>(`/api/v1/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    if (res.ok && res.data) {
      setUsers((prev) => prev.map((u) => (u.id === id ? res.data!.user : u)));
      pushToast({ title: isVi ? 'Đã cập nhật vai trò' : 'Role updated', tone: 'success' });
    } else {
      pushToast({
        title: formatAuthError(locale, res.error?.code, res.error?.message),
        tone: 'error',
      });
    }
    setBusyId(null);
  };

  const handleToggleLock = async (target: AdminUserSummary) => {
    const nextStatus = target.status === 'suspended' ? 'active' : 'suspended';
    setBusyId(target.id);
    const res = await apiFetch<{ user: AdminUserSummary }>(
      `/api/v1/admin/users/${target.id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      },
    );
    if (res.ok && res.data) {
      setUsers((prev) => prev.map((u) => (u.id === target.id ? res.data!.user : u)));
      pushToast({
        title:
          nextStatus === 'suspended'
            ? isVi
              ? 'Đã khóa tài khoản'
              : 'Account locked'
            : isVi
              ? 'Đã mở khóa tài khoản'
              : 'Account unlocked',
        tone: 'success',
      });
    } else {
      pushToast({
        title: formatAuthError(locale, res.error?.code, res.error?.message),
        tone: 'error',
      });
    }
    setBusyId(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          {isVi ? 'Quản lý người dùng' : 'User management'}
        </h2>
        <Badge tone={isSuperAdmin ? 'pro' : 'neutral'} size="sm">
          {pagination.total} {isVi ? 'tài khoản' : 'users'}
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
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isVi ? 'Tìm theo email hoặc họ tên...' : 'Search by email or name...'}
            className="tn-input h-9 pl-9 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            aria-label={isVi ? 'Lọc vai trò' : 'Filter by role'}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="tn-input h-9 w-auto min-w-[7.5rem] py-0 text-xs"
          >
            <option value="">{isVi ? 'Tất cả vai trò' : 'All roles'}</option>
            <option value="user">user</option>
            <option value="admin">admin</option>
            <option value="super_admin">super_admin</option>
          </select>
          <select
            aria-label={isVi ? 'Lọc trạng thái' : 'Filter by status'}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="tn-input h-9 w-auto min-w-[7.5rem] py-0 text-xs"
          >
            <option value="">{isVi ? 'Mọi trạng thái' : 'All statuses'}</option>
            <option value="active">{isVi ? 'Hoạt động' : 'Active'}</option>
            <option value="suspended">{isVi ? 'Đã khóa' : 'Suspended'}</option>
          </select>
        </div>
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
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">{isVi ? 'Người dùng' : 'User'}</th>
              <th className="px-4 py-3 font-medium">{isVi ? 'Gói' : 'Plan'}</th>
              <th className="px-4 py-3 font-medium">{isVi ? 'Trạng thái' : 'Status'}</th>
              <th className="px-4 py-3 font-medium">{isVi ? 'Vai trò' : 'Role'}</th>
              <th className="px-4 py-3 text-right font-medium">{isVi ? 'Thao tác' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-sm text-slate-500">
                  {isVi ? 'Đang tải danh sách...' : 'Loading users...'}
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-sm text-slate-500">
                  {isVi ? 'Không có người dùng phù hợp.' : 'No matching users.'}
                </td>
              </tr>
            ) : (
              users.map((entry) => {
                const canToggleStatus =
                  entry.id !== currentUserId && (isSuperAdmin || entry.role === 'user');
                return (
                  <tr key={entry.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {entry.fullName}
                      </p>
                      <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        {entry.email}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={entry.planTier === 'free' ? 'free' : 'pro'} size="sm">
                        {entry.planTier}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone={entry.status === 'suspended' ? 'neutral' : 'info'} size="sm">
                          {entry.status === 'suspended'
                            ? isVi
                              ? 'Đã khóa'
                              : 'Suspended'
                            : isVi
                              ? 'Hoạt động'
                              : 'Active'}
                        </Badge>
                        {entry.emailVerified ? (
                          <Badge tone="free" size="sm">
                            {isVi ? 'Verified' : 'Verified'}
                          </Badge>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {isSuperAdmin ? (
                        <select
                          aria-label={`Role for ${entry.email}`}
                          value={entry.role}
                          disabled={busyId === entry.id || entry.id === currentUserId}
                          onChange={(e) => void handleRoleChange(entry.id, e.target.value as RoleCode)}
                          className="tn-input h-8 w-auto min-w-[8rem] py-0 font-mono text-xs"
                        >
                          <option value="user">user</option>
                          <option value="admin">admin</option>
                          <option value="super_admin">super_admin</option>
                        </select>
                      ) : (
                        <Badge tone="neutral" size="sm">
                          {entry.role}
                        </Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => void handleOpenDetail(entry.id)}
                          aria-label={isVi ? 'Xem chi tiết' : 'View details'}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        {canToggleStatus ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={busyId === entry.id}
                            onClick={() => void handleToggleLock(entry)}
                            aria-label={
                              entry.status === 'suspended'
                                ? isVi
                                  ? 'Mở khóa'
                                  : 'Unlock'
                                : isVi
                                  ? 'Khóa'
                                  : 'Lock'
                            }
                          >
                            {entry.status === 'suspended' ? (
                              <Unlock className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                            ) : (
                              <Lock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                            )}
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })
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
              onClick={() => void loadUsers(pagination.page - 1)}
            >
              {isVi ? 'Trước' : 'Prev'}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => void loadUsers(pagination.page + 1)}
            >
              {isVi ? 'Sau' : 'Next'}
            </Button>
          </div>
        </div>
      ) : null}

      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={isVi ? 'Hồ sơ & lịch sử hoạt động' : 'Profile & activity history'}
        closeLabel={isVi ? 'Đóng' : 'Close'}
      >
        {detailLoading || !selectedUser ? (
          <p className="text-sm text-slate-500">{isVi ? 'Đang tải...' : 'Loading...'}</p>
        ) : (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
              <div>
                <p className="text-slate-500 dark:text-slate-400">{isVi ? 'Họ tên' : 'Name'}</p>
                <p className="font-semibold text-slate-900 dark:text-white">{selectedUser.fullName}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Email</p>
                <p className="font-mono text-slate-900 dark:text-white break-all">{selectedUser.email}</p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">{isVi ? 'Phiên đang mở' : 'Active sessions'}</p>
                <p className="font-semibold tabular-nums text-slate-900 dark:text-white">
                  {selectedUser.activeSessionsCount}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">{isVi ? 'Lượt dùng công cụ' : 'Tool usage'}</p>
                <p className="font-semibold tabular-nums text-slate-900 dark:text-white">
                  {selectedUser.usageCount}
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {isVi ? 'Sự kiện gần đây' : 'Recent audit events'}
              </h3>
              {selectedUser.recentAudit.length === 0 ? (
                <p className="mt-1.5 text-xs text-slate-500">{isVi ? 'Chưa có sự kiện.' : 'No events yet.'}</p>
              ) : (
                <ul className="mt-2 max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 text-xs dark:divide-slate-800 dark:border-slate-800">
                  {selectedUser.recentAudit.map((evt) => (
                    <li key={evt.id} className="flex items-center justify-between gap-2 px-3 py-2">
                      <span className="font-mono text-[11px] text-slate-800 dark:text-slate-200">
                        {evt.action}
                      </span>
                      <span className="shrink-0 text-[11px] text-slate-500">
                        {new Date(evt.createdAt).toLocaleString(isVi ? 'vi-VN' : 'en-US')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
