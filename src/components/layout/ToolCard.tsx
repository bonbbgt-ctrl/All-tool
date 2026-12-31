import { ArrowUpRight, ChevronRight } from 'lucide-react';
import { getCategoryBySlug } from '../../data/demoCatalog';
import { useApp } from '../../hooks/useAppContext';
import type { ToolRecord } from '../../types';
import { Badge } from '../ui/Badge';
import { ToolIcon } from '../ui/ToolIcon';
import { AppLink } from './AppLink';

export function ToolCard({ tool }: { tool: ToolRecord }) {
  const { locale, t, localePath } = useApp();
  const translation = tool.translations[locale];
  const category = getCategoryBySlug(tool.categorySlug);
  const isPro = tool.tier === 'pro';

  return (
    <AppLink
      href={localePath(`tools/${tool.slug}`)}
      className="tn-surface-interactive group flex h-full flex-row items-center gap-3 p-3 sm:flex-col sm:items-stretch sm:gap-0 sm:p-4 focus-visible:rounded-xl"
    >
      {/* Top row on desktop / Left icon on mobile */}
      <div className="flex shrink-0 items-center justify-between gap-2 sm:w-full">
        <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-700 transition-colors duration-150 group-hover:border-blue-200 group-hover:bg-blue-50 group-hover:text-blue-600 sm:h-9 sm:w-9 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-200 dark:group-hover:border-blue-500/40 dark:group-hover:bg-blue-500/15 dark:group-hover:text-blue-400">
          <ToolIcon name={tool.iconName} className="h-[18px] w-[18px] sm:h-4 sm:w-4" />
        </div>

        {/* Desktop-only badge + hover arrow */}
        <div className="hidden items-center gap-1.5 sm:flex shrink-0">
          <Badge tone={isPro ? 'pro' : 'free'} size="md">
            {isPro ? t.common.pro : t.common.free}
          </Badge>
          <ArrowUpRight
            className="h-3.5 w-3.5 text-slate-300 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-600 dark:text-slate-600 dark:group-hover:text-blue-400"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Main text body */}
      <div className="min-w-0 flex-1 sm:mt-3 sm:flex sm:flex-1 sm:flex-col">
        <h3 className="truncate text-[14px] font-semibold leading-snug text-slate-900 group-hover:text-blue-700 sm:text-[14.5px] dark:text-slate-100 dark:group-hover:text-blue-300 transition-colors">
          {translation.title}
        </h3>
        <p className="mt-0.5 truncate text-[12px] leading-snug text-slate-600 sm:mt-1 sm:line-clamp-2 sm:whitespace-normal sm:text-[12.5px] dark:text-slate-400">
          {translation.shortDescription}
        </p>

        {category ? (
          <div className="mt-auto hidden items-center justify-between border-t border-slate-100 pt-2.5 text-[11.5px] text-slate-500 sm:flex sm:pt-2.5 sm:mt-3 dark:border-slate-800/80 dark:text-slate-400">
            <span className="truncate">{category.name[locale]}</span>
            <span className="shrink-0 font-medium text-blue-600 opacity-0 transition-opacity duration-150 group-hover:opacity-100 dark:text-blue-400">
              {locale === 'vi' ? 'Mở' : 'Open'}
            </span>
          </div>
        ) : null}
      </div>

      {/* Mobile-only right badge + chevron */}
      <div className="flex shrink-0 items-center gap-1.5 sm:hidden">
        <Badge tone={isPro ? 'pro' : 'free'} size="sm">
          {isPro ? t.common.pro : t.common.free}
        </Badge>
        <ChevronRight className="h-4 w-4 text-slate-300 dark:text-slate-600" aria-hidden="true" />
      </div>
    </AppLink>
  );
}
