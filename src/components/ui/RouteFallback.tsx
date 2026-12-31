export function RouteFallback({ label }: { label?: string }) {
  return (
    <div
      className="flex min-h-[240px] w-full items-center justify-center px-4 py-12"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-2.5 text-sm text-slate-500 dark:text-slate-400">
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 dark:border-slate-700 dark:border-t-blue-500"
          aria-hidden="true"
        />
        <span>{label ?? 'Loading...'}</span>
      </div>
    </div>
  );
}
