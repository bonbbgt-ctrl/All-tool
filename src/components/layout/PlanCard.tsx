import { Check } from 'lucide-react';
import { cn } from '../../lib/cn';
import { AppLink } from './AppLink';
import { buttonClassName } from '../ui/Button';

export interface PlanCardProps {
  name: string;
  audience: string;
  price: string;
  period: string;
  features: string[];
  ctaLabel: string;
  ctaHref: string;
  highlighted?: boolean;
  headingAs?: 'h2' | 'h3';
  priceTabular?: boolean;
  showSlash?: boolean;
}

export function PlanCard({
  name,
  audience,
  price,
  period,
  features,
  ctaLabel,
  ctaHref,
  highlighted = false,
  headingAs = 'h3',
  priceTabular = false,
  showSlash = false,
}: PlanCardProps) {
  const Heading = headingAs;

  return (
    <div
      className={cn(
        'flex h-full flex-col rounded-xl border bg-white p-5 dark:bg-[#0F172A]',
        highlighted
          ? 'border-blue-200 dark:border-blue-500/40'
          : 'border-slate-200 dark:border-slate-800',
      )}
    >
      <div className="flex items-baseline justify-between gap-2">
        <Heading className="text-base font-semibold text-slate-900 dark:text-white">
          {name}
        </Heading>
        <span
          className={cn(
            'text-xs font-medium shrink-0',
            highlighted
              ? 'text-indigo-600 dark:text-indigo-400'
              : 'text-slate-500 dark:text-slate-400',
          )}
        >
          {audience}
        </span>
      </div>

      <div className="mt-3 flex items-baseline gap-1.5">
        <span
          className={cn(
            'text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white',
            priceTabular && 'tabular-nums',
          )}
        >
          {price}
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {showSlash ? `/ ${period}` : period}
        </span>
      </div>

      <ul className="mt-4 flex-1 space-y-2 border-t border-slate-100 pt-4 text-[13px] text-slate-700 sm:text-sm dark:border-slate-800 dark:text-slate-300">
        {features.map((item) => (
          <li key={item} className="flex items-center gap-2">
            <Check
              className={cn(
                'h-4 w-4 shrink-0',
                highlighted
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-emerald-600 dark:text-emerald-400',
              )}
              aria-hidden="true"
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>

      <AppLink
        href={ctaHref}
        className={cn(
          buttonClassName({ variant: highlighted ? 'primary' : 'secondary', size: 'md' }),
          'mt-5 w-full',
        )}
      >
        {ctaLabel}
      </AppLink>
    </div>
  );
}
