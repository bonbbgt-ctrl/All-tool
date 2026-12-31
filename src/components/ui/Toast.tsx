import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { useApp } from '../../hooks/useAppContext';
import { cn } from '../../lib/cn';

const toneStyles = {
  info: {
    container:
      'border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100',
    icon: <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />,
  },
  success: {
    container:
      'border-emerald-200 bg-white text-slate-900 dark:border-emerald-900/70 dark:bg-slate-900 dark:text-slate-100',
    icon: (
      <CheckCircle2
        className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0"
        aria-hidden="true"
      />
    ),
  },
  warning: {
    container:
      'border-amber-200 bg-white text-slate-900 dark:border-amber-900/70 dark:bg-slate-900 dark:text-slate-100',
    icon: (
      <TriangleAlert
        className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0"
        aria-hidden="true"
      />
    ),
  },
  error: {
    container:
      'border-red-200 bg-white text-slate-900 dark:border-red-900/70 dark:bg-slate-900 dark:text-slate-100',
    icon: (
      <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
    ),
  },
};

export function ToastViewport() {
  const { toasts, dismissToast, t } = useApp();

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="tn-safe-toast fixed right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 pointer-events-none"
    >
      {toasts.map((toast) => {
        const style = toneStyles[toast.tone];
        return (
          <div
            key={toast.id}
            className={cn(
              'tn-enter pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-sm',
              style.container,
            )}
          >
            <span className="mt-0.5">{style.icon}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium leading-snug">{toast.title}</p>
              {toast.description ? (
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  {toast.description}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label={t.common.close}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
