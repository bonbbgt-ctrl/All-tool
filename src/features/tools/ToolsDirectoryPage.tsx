import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { DEMO_CATEGORIES, DEMO_TOOLS } from '../../data/demoCatalog';
import { useApp } from '../../hooks/useAppContext';
import { filterTools } from '../../lib/catalog';
import { cn } from '../../lib/cn';
import type { ToolTier } from '../../types';
import { Breadcrumbs } from '../../components/layout/Breadcrumbs';
import { EmptyState } from '../../components/layout/EmptyState';
import { ToolCard } from '../../components/layout/ToolCard';
import { Dropdown } from '../../components/ui/Dropdown';

export function ToolsDirectoryPage() {
  const { locale, t, localePath } = useApp();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedTier, setSelectedTier] = useState<ToolTier | 'all'>('all');
  const [viewMode, setViewMode] = useState<'all' | 'popular' | 'featured' | 'recent'>('all');
  const [query, setQuery] = useState('');

  const filteredTools = useMemo(
    () =>
      filterTools(DEMO_TOOLS, {
        locale,
        category: selectedCategory,
        tier: selectedTier,
        query,
        popularOnly: viewMode === 'popular',
        featuredOnly: viewMode === 'featured',
        recentOnly: viewMode === 'recent',
      }),
    [locale, selectedCategory, selectedTier, query, viewMode],
  );

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedTier('all');
    setViewMode('all');
    setQuery('');
  };

  return (
    <div className="tn-page">
      <Breadcrumbs
        items={[
          { label: locale === 'vi' ? 'Trang chủ' : 'Home', href: localePath() },
          { label: t.tools.directoryTitle },
        ]}
      />

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="tn-heading-page">
            {t.tools.directoryTitle}
          </h1>
          <p className="tn-subtitle">
            {t.tools.directorySubtitle}
          </p>
        </div>
        <p className="shrink-0 text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
          {filteredTools.length} {t.common.resultsCount}
        </p>
      </div>

      {/* Filter Bar */}
      <div className="tn-surface mt-5 flex flex-col gap-2.5 bg-slate-50/70 p-3 dark:bg-[#0F172A]">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.common.searchPlaceholderShort}
              aria-label={t.common.searchPlaceholder}
              className="tn-input h-10 pl-9 pr-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <Dropdown
              label={t.tools.categoryLabel}
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={[
                { value: 'all', label: t.tools.allCategories },
                ...DEMO_CATEGORIES.map((cat) => ({
                  value: cat.slug,
                  label: cat.name[locale],
                })),
              ]}
            />

            <Dropdown
              label={t.tools.tierLabel}
              align="right"
              value={selectedTier}
              onChange={(val) => setSelectedTier(val as ToolTier | 'all')}
              options={[
                { value: 'all', label: `${t.tools.tierLabel}: ${t.common.all}` },
                { value: 'free', label: t.common.free },
                { value: 'pro', label: t.common.pro },
              ]}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-200/80 pt-2.5 dark:border-slate-800">
          {(
            [
              { id: 'all', label: t.common.all },
              { id: 'popular', label: t.tools.popularTab },
              { id: 'featured', label: t.tools.featuredTab },
              { id: 'recent', label: t.tools.recentTab },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewMode(tab.id)}
              aria-pressed={viewMode === tab.id}
              className={cn(
                'h-9 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer',
                viewMode === tab.id
                  ? 'bg-slate-900 text-white dark:bg-blue-600 dark:text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:text-white',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      <div className="mt-5">
        {filteredTools.length === 0 ? (
          <EmptyState
            title={t.common.noResultsTitle}
            body={t.common.noResultsBody}
            actionLabel={t.common.clearFilters}
            onAction={resetFilters}
          />
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-3 xl:grid-cols-4">
            {filteredTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
