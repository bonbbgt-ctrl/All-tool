import { ChevronRight } from 'lucide-react';
import { AppLink } from './AppLink';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-3.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 sm:mb-4 dark:text-slate-400">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
            {idx > 0 ? <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" /> : null}
            {item.href && !isLast ? (
              <AppLink
                href={item.href}
                className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
              >
                {item.label}
              </AppLink>
            ) : (
              <span className="font-medium text-slate-800 dark:text-slate-200">{item.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
