import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import { DEMO_TOOLS } from '../../data/demoCatalog';
import { useApp } from '../../hooks/useAppContext';
import { filterTools } from '../../lib/catalog';
import { Breadcrumbs } from '../../components/layout/Breadcrumbs';
import { EmptyState } from '../../components/layout/EmptyState';
import { ToolCard } from '../../components/layout/ToolCard';
import { Button } from '../../components/ui/Button';

export function SearchResultsPage({ initialQuery }: { initialQuery: string }) {
  const { locale, t, localePath, navigate } = useApp();
  const [inputValue, setInputValue] = useState(initialQuery);

  useEffect(() => {
    setInputValue(initialQuery);
  }, [initialQuery]);

  const results = useMemo(
    () => filterTools(DEMO_TOOLS, { locale, query: initialQuery }),
    [locale, initialQuery],
  );

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = inputValue.trim();
    navigate(trimmed ? `${localePath('search')}?q=${encodeURIComponent(trimmed)}` : localePath('search'));
  };

  return (
    <div className="tn-page">
      <Breadcrumbs
        items={[
          { label: locale === 'vi' ? 'Trang chủ' : 'Home', href: localePath() },
          { label: t.tools.searchTitle },
        ]}
      />

      <h1 className="tn-heading-page">
        {t.tools.searchTitle}
      </h1>
      <p className="tn-subtitle">
        {t.tools.searchSubtitle}
      </p>

      <form onSubmit={handleSubmit} className="mt-4 flex max-w-2xl flex-row items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            placeholder={t.common.searchPlaceholderShort}
            aria-label={t.common.searchPlaceholder}
            className="tn-input h-10 border-slate-300 pl-9 pr-3 dark:border-slate-700 dark:bg-[#0F172A] dark:text-white"
          />
        </div>
        <Button type="submit" size="md" className="h-10 shrink-0 px-4">
          {t.common.searchAction}
        </Button>
      </form>

      <p className="mt-4 text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
        {results.length} {t.common.resultsCount}
        {initialQuery ? ` · “${initialQuery}”` : ''}
      </p>

      <div className="mt-4">
        {results.length === 0 ? (
          <EmptyState
            title={t.common.noResultsTitle}
            body={t.common.noResultsBody}
            actionLabel={t.common.clearFilters}
            onAction={() => navigate(localePath('tools'))}
          />
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-3">
            {results.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
