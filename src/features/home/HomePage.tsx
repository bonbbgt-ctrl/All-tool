import { useState, type FormEvent } from 'react';
import { ArrowRight, ChevronDown, Search } from 'lucide-react';
import {
  DEMO_BLOG_POSTS,
  DEMO_CATEGORIES,
  DEMO_FAQS,
  DEMO_TOOLS,
  HERO_VISUAL_URL,
} from '../../data/demoCatalog';
import { useApp } from '../../hooks/useAppContext';
import { cn } from '../../lib/cn';
import { filterTools } from '../../lib/catalog';
import { AppLink } from '../../components/layout/AppLink';
import { PlanCard } from '../../components/layout/PlanCard';
import { ToolCard } from '../../components/layout/ToolCard';
import { Button } from '../../components/ui/Button';
import { ToolIcon } from '../../components/ui/ToolIcon';

export function HomePage() {
  const { locale, t, localePath, navigate } = useApp();
  const [heroQuery, setHeroQuery] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string>(DEMO_FAQS[0]?.id ?? '');
  const [heroImageError, setHeroImageError] = useState(false);

  const popularTools = filterTools(DEMO_TOOLS, { locale, popularOnly: true }).slice(0, 6);
  const featuredTools = filterTools(DEMO_TOOLS, { locale, featuredOnly: true }).slice(0, 4);
  const recentTools = filterTools(DEMO_TOOLS, { locale, recentOnly: true }).slice(0, 4);

  const handleHeroSearch = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = heroQuery.trim();
    navigate(trimmed ? `${localePath('search')}?q=${encodeURIComponent(trimmed)}` : localePath('tools'));
  };

  return (
    <div className="bg-white dark:bg-[#0B1120]">
      {/* Hero Section */}
      <section className="border-b border-slate-200/80 bg-slate-50/50 dark:border-slate-800/80 dark:bg-[#0B1120]">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9 lg:py-11">
          <div className="grid grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="min-w-0 lg:col-span-6 space-y-3.5 sm:space-y-4">
              <h1 className="text-balance text-[clamp(1.625rem,3.3vw,2.75rem)] font-bold leading-[1.15] tracking-[-0.025em] text-slate-900 dark:text-white">
                {t.home.heroHeadline}
              </h1>
              <p className="max-w-lg text-[13.5px] leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-300">
                <span className="sm:hidden">{t.home.heroDescriptionShort}</span>
                <span className="hidden sm:inline">{t.home.heroDescription}</span>
              </p>

              <form
                onSubmit={handleHeroSearch}
                className="flex flex-row items-center gap-2 pt-0.5"
                role="search"
                aria-label={t.common.searchAction}
              >
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={heroQuery}
                    onChange={(event) => setHeroQuery(event.target.value)}
                    placeholder={t.common.searchPlaceholderShort}
                    aria-label={t.common.searchPlaceholder}
                    className="tn-input h-10 rounded-xl border-slate-300 pl-9 pr-3 text-sm sm:h-11 dark:border-slate-700 dark:bg-[#0F172A] dark:text-white"
                  />
                </div>
                <Button type="submit" size="md" className="h-10 shrink-0 rounded-xl px-4 sm:h-11 sm:px-5">
                  {t.common.searchAction}
                </Button>
              </form>

              <div className="flex flex-wrap items-center gap-5 pt-0.5 text-sm">
                <AppLink
                  href={localePath('tools')}
                  className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                >
                  {t.home.heroPrimaryCta}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </AppLink>
                <a
                  href="#categories"
                  className="font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
                >
                  {t.home.heroSecondaryCta}
                </a>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700/80 dark:bg-slate-900">
                {heroImageError ? (
                  <div className="flex aspect-[16/9] w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50 to-slate-200 p-6 text-center dark:from-slate-900 dark:via-blue-950/50 dark:to-slate-900">
                    <ToolIcon name="Layers" className="mb-2 h-8 w-8 text-blue-600 dark:text-blue-400" />
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      ToolNova Workspace
                    </p>
                  </div>
                ) : (
                  <img
                    src={HERO_VISUAL_URL}
                    alt={
                      locale === 'vi'
                        ? 'Minh họa không gian giao diện mô-đun ToolNova'
                        : 'Layered modular interface illustration for ToolNova workspace'
                    }
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImageError(true)}
                    className="aspect-[16/9] w-full object-cover dark:brightness-[0.82] dark:contrast-[1.06]"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section id="categories" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="tn-heading-section">
              {t.home.categoriesTitle}
            </h2>
            <p className="tn-subtitle">
              {t.home.categoriesSubtitle}
            </p>
          </div>
          <AppLink
            href={localePath('tools')}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 sm:text-sm dark:text-blue-400 whitespace-nowrap shrink-0"
          >
            {t.common.viewAll}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </AppLink>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          {DEMO_CATEGORIES.map((category) => (
            <AppLink
              key={category.id}
              href={localePath(`categories/${category.slug}`)}
              className="tn-surface-interactive group flex h-full flex-col p-3.5 sm:p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-700 transition-colors group-hover:border-blue-200 group-hover:bg-blue-50 group-hover:text-blue-600 sm:h-9 sm:w-9 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-200 dark:group-hover:border-blue-500/40 dark:group-hover:bg-blue-500/15 dark:group-hover:text-blue-400">
                  <ToolIcon name={category.iconName} className="h-4 w-4" />
                </div>
                <span className="text-[11px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
                  {category.toolCount}
                </span>
              </div>
              <h3 className="mt-2.5 text-[13.5px] font-semibold leading-snug text-slate-900 group-hover:text-blue-700 sm:mt-3 sm:text-[14.5px] dark:text-white dark:group-hover:text-blue-300 transition-colors">
                {category.name[locale]}
              </h3>
              <p className="mt-1 line-clamp-2 flex-1 text-[12px] leading-snug text-slate-600 sm:text-[12.5px] dark:text-slate-400">
                {category.description[locale]}
              </p>
            </AppLink>
          ))}
        </div>
      </section>

      {/* Popular Tools */}
      <section className="border-t border-slate-200/80 bg-slate-50/50 dark:border-slate-800/80 dark:bg-[#090F1D]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 className="tn-heading-section">
                {t.home.popularTitle}
              </h2>
              <p className="tn-subtitle">
                {t.home.popularSubtitle}
              </p>
            </div>
            <AppLink
              href={localePath('tools')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 sm:text-sm dark:text-blue-400 whitespace-nowrap shrink-0"
            >
              {t.common.viewAll}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </AppLink>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:mt-5 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-3">
            {popularTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </div>
      </section>

      {/* Featured & Recently Added — locked top & bottom edges on desktop */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-8">
          <div className="flex min-w-0 flex-col lg:col-span-7">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <h2 className="tn-heading-section">
                  {t.home.featuredTitle}
                </h2>
                <p className="tn-subtitle">
                  {t.home.featuredSubtitle}
                </p>
              </div>
            </div>
            <div className="mt-4 grid flex-1 grid-cols-1 gap-2 sm:mt-5 sm:grid-cols-2 sm:gap-3.5">
              {featuredTools.map((tool) => (
                <ToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          </div>

          <div className="flex min-w-0 flex-col lg:col-span-5">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <h2 className="tn-heading-section">
                  {t.home.recentTitle}
                </h2>
                <p className="tn-subtitle">
                  {t.home.recentSubtitle}
                </p>
              </div>
            </div>

            <div className="tn-surface mt-4 grid flex-1 grid-rows-4 divide-y divide-slate-200 sm:mt-5 dark:divide-slate-800">
              {recentTools.map((tool) => (
                <AppLink
                  key={tool.id}
                  href={localePath(`tools/${tool.slug}`)}
                  className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 first:rounded-t-xl last:rounded-b-xl"
                >
                  <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-700 group-hover:border-blue-200 group-hover:bg-blue-50 group-hover:text-blue-600 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-200 dark:group-hover:border-blue-500/40 dark:group-hover:bg-blue-500/15 dark:group-hover:text-blue-400 transition-colors">
                    <ToolIcon name={tool.iconName} className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="truncate text-[13.5px] font-semibold text-slate-900 group-hover:text-blue-700 sm:text-sm dark:text-slate-100 dark:group-hover:text-blue-300">
                        {tool.translations[locale].title}
                      </h3>
                      <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        {tool.publishedAt}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-600 dark:text-slate-400">
                      {tool.translations[locale].shortDescription}
                    </p>
                  </div>
                </AppLink>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Free vs Pro */}
      <section className="border-t border-slate-200/80 bg-slate-50/50 dark:border-slate-800/80 dark:bg-[#090F1D]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div>
            <h2 className="tn-heading-section">
              {t.home.plansTitle}
            </h2>
            <p className="tn-subtitle">
              {t.home.plansSubtitle}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <PlanCard
              name={t.home.freePlanName}
              audience={t.home.freePlanAudience}
              price={t.home.freePlanPrice}
              period={t.home.freePlanPeriod}
              features={t.home.freePlanFeatures}
              ctaLabel={t.home.freePlanCta}
              ctaHref={localePath('register')}
              priceTabular
            />
            <PlanCard
              name={t.home.proPlanName}
              audience={t.home.proPlanAudience}
              price={t.home.proPlanPrice}
              period={t.home.proPlanPeriod}
              features={t.home.proPlanFeatures}
              ctaLabel={t.home.proPlanCta}
              ctaHref={localePath('pricing')}
              highlighted
              showSlash
            />
          </div>
        </div>
      </section>

      {/* Blog Preview — horizontal compact rows on mobile, crisp 3-col cards on md+ */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="tn-heading-section">
              {t.home.blogTitle}
            </h2>
            <p className="tn-subtitle">
              {t.home.blogSubtitle}
            </p>
          </div>
          <AppLink
            href={localePath('blog')}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 sm:text-sm dark:text-blue-400 whitespace-nowrap shrink-0"
          >
            {t.common.viewAll}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </AppLink>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
          {DEMO_BLOG_POSTS.map((post) => {
            const localized = post.content[locale];
            return (
              <AppLink
                key={post.id}
                href={localePath(`blog/${post.slug}`)}
                className="tn-surface-interactive group flex h-full flex-row overflow-hidden md:flex-col"
              >
                <div className="w-24 shrink-0 overflow-hidden bg-slate-100 md:aspect-[16/10] md:w-full dark:bg-slate-800">
                  <img
                    src={post.coverImageUrl}
                    alt={localized.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-center p-3.5 md:justify-start md:p-4">
                  <p className="text-[11px] text-slate-500 tabular-nums md:text-xs dark:text-slate-400">
                    {post.publishedAt}
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    {post.readingTimeMinutes} {t.common.minutesRead}
                  </p>
                  <h3 className="mt-1 line-clamp-2 text-[13.5px] font-semibold leading-snug text-slate-900 group-hover:text-blue-700 md:mt-2 md:text-[15px] dark:text-white dark:group-hover:text-blue-300 transition-colors">
                    {localized.title}
                  </h3>
                  <p className="mt-1.5 hidden line-clamp-2 flex-1 text-[13px] text-slate-600 md:block dark:text-slate-400">
                    {localized.excerpt}
                  </p>
                </div>
              </AppLink>
            );
          })}
        </div>
      </section>

      {/* FAQ Section — aligned to max-w-6xl vertical grid axis */}
      <section className="border-t border-slate-200/80 bg-slate-50/50 dark:border-slate-800/80 dark:bg-[#090F1D]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-8 lg:items-start">
            <div className="lg:col-span-4">
              <h2 className="tn-heading-section">
                {t.home.faqTitle}
              </h2>
              <p className="tn-subtitle">
                {t.home.faqSubtitle}
              </p>
            </div>

            <div className="tn-surface divide-y divide-slate-200 lg:col-span-8 dark:divide-slate-800">
              {DEMO_FAQS.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                      className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-sm font-semibold text-slate-900 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800/50 transition-colors cursor-pointer sm:px-5"
                    >
                      <span>{faq.question[locale]}</span>
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400 transition-transform duration-200',
                          isOpen && 'rotate-180',
                        )}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen ? (
                      <div className="px-4 pb-3.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300 sm:px-5 sm:text-sm">
                        {faq.answer[locale]}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 px-5 py-6 text-white sm:px-8 sm:py-7 md:flex-row md:items-center dark:border-slate-700 dark:bg-[#0F172A]">
          <div className="max-w-xl">
            <h2 className="text-lg font-bold tracking-tight sm:text-xl">
              {t.home.finalCtaTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
              {t.home.finalCtaBody}
            </p>
          </div>
          <AppLink
            href={localePath('tools')}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-medium text-white hover:bg-blue-500 whitespace-nowrap transition-colors"
          >
            {t.home.finalCtaButton}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </AppLink>
        </div>
      </section>
    </div>
  );
}
