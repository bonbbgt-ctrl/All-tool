import { Suspense } from 'react';
import { ArrowLeft, Check, Link2, Layers } from 'lucide-react';
import { DEMO_TOOLS, getCategoryBySlug, getToolBySlug } from '../../data/demoCatalog';
import { useApp } from '../../hooks/useAppContext';
import { getRelatedTools } from '../../lib/catalog';
import { AppLink } from '../../components/layout/AppLink';
import { Breadcrumbs } from '../../components/layout/Breadcrumbs';
import { EmptyState } from '../../components/layout/EmptyState';
import { NoticeBanner } from '../../components/layout/NoticeBanner';
import { ToolCard } from '../../components/layout/ToolCard';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { RouteFallback } from '../../components/ui/RouteFallback';
import { ToolIcon } from '../../components/ui/ToolIcon';
import { DevToolWorkspace, isActiveDevTool } from '../dev-tools/DevToolRegistry';

export function ToolDetailPage({ slug }: { slug: string }) {
  const { locale, t, localePath, navigate, pushToast } = useApp();
  const tool = getToolBySlug(slug);

  if (!tool) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          title={t.tools.toolNotFoundTitle}
          body={t.tools.toolNotFoundBody}
          actionLabel={t.common.backToTools}
          onAction={() => navigate(localePath('tools'))}
        />
      </div>
    );
  }

  const tr = tool.translations[locale];
  const category = getCategoryBySlug(tool.categorySlug);
  const relatedTools = getRelatedTools(DEMO_TOOLS, tool, 3);
  const hasLiveEngine = isActiveDevTool(tool.slug);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      pushToast({ title: t.common.linkCopied, tone: 'success' });
    } catch {
      pushToast({ title: t.common.copyLink, description: window.location.href, tone: 'info' });
    }
  };

  return (
    <div className="tn-page">
      <Breadcrumbs
        items={[
          { label: locale === 'vi' ? 'Trang chủ' : 'Home', href: localePath() },
          { label: t.nav.tools, href: localePath('tools') },
          ...(category
            ? [{ label: category.name[locale], href: localePath(`categories/${category.slug}`) }]
            : []),
          { label: tr.title },
        ]}
      />

      {/* Tool Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
            <ToolIcon name={tool.iconName} className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                {tr.title}
              </h1>
              <Badge tone={tool.tier === 'pro' ? 'pro' : 'free'}>
                {tool.tier === 'pro' ? t.common.pro : t.common.free}
              </Badge>
              {hasLiveEngine ? (
                <Badge tone="info" size="sm">
                  {locale === 'vi' ? 'Đang hoạt động' : 'Live'}
                </Badge>
              ) : null}
            </div>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
              {tr.shortDescription}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
          <Button variant="secondary" size="sm" onClick={handleCopyLink}>
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            {t.common.copyLink}
          </Button>
        </div>
      </div>

      {hasLiveEngine ? (
        <div className="mt-5">
          <Suspense
            fallback={
              <RouteFallback
                label={locale === 'vi' ? 'Đang tải công cụ...' : 'Loading tool workspace...'}
              />
            }
          >
            <DevToolWorkspace tool={tool} />
          </Suspense>
        </div>
      ) : (
        <>
          <NoticeBanner
            title={t.tools.workspacePlaceholderTitle}
            body={t.tools.workspacePlaceholderBody}
            className="mt-4"
          />

          {/* Structured Tool Template Workspace Shell — equal height columns on desktop */}
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
            <div className="flex min-w-0 flex-col lg:col-span-8">
              <div className="tn-surface grid h-full grid-cols-1 gap-3.5 p-4 sm:grid-cols-2 sm:p-5">
                <div className="flex min-h-[190px] flex-col justify-between rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-900/60">
                  <div>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {tr.inputLabel}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {locale === 'vi'
                        ? 'Khu vực nhập dữ liệu hoặc chọn tệp kích hoạt ở Phase 2.'
                        : 'Input controls and file uploaders activate in Phase 2.'}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500">
                    <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="break-all font-mono">{tool.slug}</span>
                  </div>
                </div>

                <div className="flex min-h-[190px] flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/40 p-4 dark:border-slate-800 dark:bg-slate-900/30">
                  <div>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {tr.outputLabel}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {locale === 'vi'
                        ? 'Khung xem trước kết quả và tải xuống.'
                        : 'Structured result preview and export area.'}
                    </p>
                  </div>
                  <div className="mt-5 space-y-2">
                    <div className="h-2.5 w-3/4 rounded bg-slate-200/80 dark:bg-slate-800" />
                    <div className="h-2.5 w-1/2 rounded bg-slate-200/60 dark:bg-slate-800/70" />
                  </div>
                </div>
              </div>
            </div>

            <aside className="flex min-w-0 flex-col lg:col-span-4">
              <div className="tn-surface flex h-full flex-col justify-between p-4 sm:p-5">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {t.tools.capabilitiesTitle}
                  </h2>
                  <ul className="mt-3 space-y-2.5 text-[13px] text-slate-600 dark:text-slate-300">
                    {tr.capabilities.map((cap) => (
                      <li key={cap} className="flex items-start gap-2">
                        <Check
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400"
                          aria-hidden="true"
                        />
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">{tool.publishedAt}</span>
                    {category ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <AppLink
                          href={localePath(`categories/${category.slug}`)}
                          className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
                        >
                          <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                          {category.name[locale]}
                        </AppLink>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </>
      )}

      {/* Overview */}
      <div className="tn-surface mt-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            {hasLiveEngine
              ? locale === 'vi'
                ? 'Tổng quan công cụ'
                : 'Tool overview'
              : locale === 'vi'
                ? 'Tổng quan kiến trúc công cụ'
                : 'Template overview'}
          </h2>
          {hasLiveEngine && category ? (
            <AppLink
              href={localePath(`categories/${category.slug}`)}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              {category.name[locale]}
            </AppLink>
          ) : null}
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {tr.overview}
        </p>
      </div>

      {/* Related Tools */}
      <div className="mt-9 border-t border-slate-200 pt-7 dark:border-slate-800">
        <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-white">
          {t.tools.relatedTitle}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-3">
          {relatedTools.map((item) => (
            <ToolCard key={item.id} tool={item} />
          ))}
        </div>
      </div>
    </div>
  );
}
