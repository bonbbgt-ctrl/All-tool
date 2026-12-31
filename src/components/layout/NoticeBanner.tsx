import { Info } from 'lucide-react';
import { cn } from '../../lib/cn';

interface NoticeBannerProps {
  title: string;
  body: string;
  className?: string;
}

export function NoticeBanner({ title, body, className }: NoticeBannerProps) {
  return (
    <div
      className={cn(
        'flex items-start sm:items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs leading-snug text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400',
        className,
      )}
    >
      <Info
        className="mt-0.5 sm:mt-0 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400"
        aria-hidden="true"
      />
      <p className="min-w-0">
        <span className="font-semibold text-slate-800 dark:text-slate-100">{title}:</span>{' '}
        <span>{body}</span>
      </p>
    </div>
  );
}
