import type { ReactNode } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Eraser,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AppLink } from '../../../components/layout/AppLink';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { useApp } from '../../../hooks/useAppContext';
import { cn } from '../../../lib/cn';
import { formatBytes, type DevToolTierLimits, type EffectivePlanTier, type ToolQuotaInfo } from '../types';

export type ShellStatusTone = 'idle' | 'loading' | 'success' | 'warning' | 'error';

export interface ShellStatusState {
  tone: ShellStatusTone;
  message: string;
  snippet?: string;
}

interface DevToolShellProps {
  tier: EffectivePlanTier;
  limits: DevToolTierLimits;
  quota: ToolQuotaInfo | null;
  limitSummary?: string;
  status?: ShellStatusState | null;
  durationMs?: number | null;
  copied?: boolean;
  canCopy?: boolean;
  onCopy?: () => void;
  onClear?: () => void;
  onReset?: () => void;
  onLoadSample?: () => void;
  toolbarExtra?: ReactNode;
  children: ReactNode;
  privacyNote?: string;
}

export function DevToolShell({
  tier,
  limits,
  quota,
  limitSummary,
  status,
  durationMs,
  copied,
  canCopy = false,
  onCopy,
  onClear,
  onReset,
  onLoadSample,
  toolbarExtra,
  children,
  privacyNote,
}: DevToolShellProps) {
  const { locale, localePath } = useApp();
  const isVi = locale === 'vi';

  const defaultLimitSummary =
    limitSummary ??
    (isVi
      ? `Giới hạn dữ liệu: ${formatBytes(limits.maxInputBytes)} • ${limits.defaultDailyQuota} lượt/ngày`
      : `Payload limit: ${formatBytes(limits.maxInputBytes)} • ${limits.defaultDailyQuota}/day`);

  return (
    <div className="tn-surface overflow-hidden">
      {/* Top Action & Quota Bar */}
      <div className="flex flex-col gap-3 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center gap-2">
          {onLoadSample ? (
            <Button variant="secondary" size="sm" onClick={onLoadSample}>
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {isVi ? 'Dữ liệu mẫu' : 'Sample'}
            </Button>
          ) : null}
          {onCopy ? (
            <Button variant="secondary" size="sm" onClick={onCopy} disabled={!canCopy}>
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copied ? (isVi ? 'Đã chép' : 'Copied') : isVi ? 'Sao chép' : 'Copy'}
            </Button>
          ) : null}
          {onClear ? (
            <Button variant="ghost" size="sm" onClick={onClear}>
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              {isVi ? 'Xóa' : 'Clear'}
            </Button>
          ) : null}
          {onReset ? (
            <Button variant="ghost" size="sm" onClick={onReset}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {isVi ? 'Đặt lại' : 'Reset'}
            </Button>
          ) : null}
          {toolbarExtra}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <Badge tone={tier === 'pro' ? 'pro' : 'free'} size="sm">
            {tier === 'pro' ? 'PRO' : 'FREE'}
          </Badge>
          <span className="tabular-nums">{defaultLimitSummary}</span>
          {quota ? (
            <span className="rounded-md bg-slate-200/70 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {quota.usedToday}/{quota.dailyLimit}
            </span>
          ) : null}
          {tier === 'free' ? (
            <AppLink
              href={localePath('pricing')}
              className="font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
            >
              {isVi ? 'Nâng cấp' : 'Upgrade'}
            </AppLink>
          ) : null}
        </div>
      </div>

      {/* Inline Status Banner */}
      {status && status.tone !== 'idle' ? (
        <div
          role={status.tone === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={cn(
            'border-b px-4 py-2.5 text-xs sm:px-5',
            status.tone === 'loading' &&
              'border-blue-200/70 bg-blue-50/80 text-blue-800 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-200',
            status.tone === 'success' &&
              'border-emerald-200/80 bg-emerald-50/80 text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-200',
            status.tone === 'warning' &&
              'border-amber-200/80 bg-amber-50/85 text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200',
            status.tone === 'error' &&
              'border-red-200/80 bg-red-50/85 text-red-800 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-200',
          )}
        >
          <div className="flex items-start gap-2">
            {status.tone === 'loading' ? (
              <Loader2 className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
            ) : status.tone === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : status.tone === 'warning' ? (
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-medium leading-relaxed">{status.message}</p>
              {status.snippet ? (
                <pre className="mt-2 overflow-x-auto rounded-md border border-current/15 bg-white/70 px-3 py-2 font-mono text-[11px] leading-snug dark:bg-slate-950/60">
                  {status.snippet}
                </pre>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* Main Tool Workspace Content */}
      <div className="p-4 sm:p-5">{children}</div>

      {/* Footer Privacy & Timing Strip */}
      <div className="flex flex-col gap-1.5 border-t border-slate-200/70 bg-slate-50/50 px-4 py-2.5 text-[11.5px] text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
        <div className="flex items-center gap-1.5 min-w-0">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span className="truncate sm:whitespace-normal">
            {privacyNote ??
              (isVi
                ? 'Xử lý trực tiếp trong trình duyệt — dữ liệu đầu vào không gửi lên máy chủ.'
                : 'Runs locally in your browser — input payloads are never uploaded.')}
          </span>
        </div>
        {typeof durationMs === 'number' ? (
          <span className="shrink-0 font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {durationMs < 1 ? '< 1 ms' : `${durationMs.toFixed(1)} ms`}
          </span>
        ) : null}
      </div>
    </div>
  );
}
