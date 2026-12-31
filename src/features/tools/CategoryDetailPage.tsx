import { DEMO_CATEGORIES, DEMO_TOOLS, getCategoryBySlug } from '../../data/demoCatalog';
import { useApp } from '../../hooks/useAppContext';
import { filterTools } from '../../lib/catalog';
import { AppLink } from '../../components/layout/AppLink';
import { Breadcrumbs } from '../../components/layout/Breadcrumbs';
import { EmptyState } from '../../components/layout/EmptyState';
import { ToolCard } from '../../components/layout/ToolCard';
import { ToolIcon } from '../../components/ui/ToolIcon';

export function CategoryDetailPage({ slug }: { slug: string }) {
  const { locale, t, localePath, navigate } = useApp();
  const category = getCategoryBySlug(slug);

  if (!category) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          title={t.tools.categoryNotFoundTitle}
          body={t.tools.categoryNotFoundBody}
          actionLabel={t.common.backToTools}
          onAction={() => navigate(localePath('tools'))}
        />
      </div>
    );
  }

  const tools = filterTools(DEMO_TOOLS, { locale, category: category.slug });
  const otherCategories = DEMO_CATEGORIES.filter((item) => item.slug !== category.slug).slice(0, 4);

  return (
    <div className="tn-page">
      <Breadcrumbs
        items={[
          { label: locale === 'vi' ? 'Trang chủ' : 'Home', href: localePath() },
          { label: t.nav.tools, href: localePath('tools') },
          { label: category.name[locale] },
        ]}
      />

      <div className="tn-surface flex flex-row items-center gap-4 rounded-xl bg-slate-50/70 p-4 sm:p-5 dark:bg-[#0F172A]">
        <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
          <ToolIcon name={category.iconName} className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
            {category.name[locale]}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
            {category.description[locale]}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500 tabular-nums sm:hidden dark:text-slate-400">
            {tools.length} {t.common.resultsCount}
          </p>
        </div>
        <p className="hidden sm:block text-xs font-medium text-slate-500 tabular-nums shrink-0 dark:text-slate-400">
          {tools.length} {t.common.resultsCount}
        </p>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-3">
        {tools.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>

      <div className="mt-9 border-t border-slate-200 pt-7 dark:border-slate-800">
        <h2 className="text-base font-semibold text-slate-900 sm:text-lg dark:text-white">
          {locale === 'vi' ? 'Danh mục khác' : 'Other categories'}
        </h2>
        <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          {otherCategories.map((cat) => (
            <AppLink
              key={cat.id}
              href={localePath(`categories/${cat.slug}`)}
              className="tn-surface-interactive flex items-center gap-2.5 p-3 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              <ToolIcon name={cat.iconName} className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
              <span className="truncate">{cat.name[locale]}</span>
            </AppLink>
          ))}
        </div>
      </div>
    </div>
  );
}
