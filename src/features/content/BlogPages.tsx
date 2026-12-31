import { ArrowLeft } from 'lucide-react';
import { DEMO_BLOG_POSTS, getBlogPostBySlug, getCategoryBySlug } from '../../data/demoCatalog';
import { useApp } from '../../hooks/useAppContext';
import { AppLink } from '../../components/layout/AppLink';
import { Breadcrumbs } from '../../components/layout/Breadcrumbs';
import { EmptyState } from '../../components/layout/EmptyState';

export function BlogListPage() {
  const { locale, t, localePath } = useApp();

  return (
    <div className="tn-page">
      <Breadcrumbs
        items={[
          { label: locale === 'vi' ? 'Trang chủ' : 'Home', href: localePath() },
          { label: t.content.blogTitle },
        ]}
      />

      <div className="max-w-2xl">
        <h1 className="tn-heading-page">
          {t.content.blogTitle}
        </h1>
        <p className="tn-subtitle">
          {t.content.blogSubtitle}
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
        {DEMO_BLOG_POSTS.map((post) => {
          const localized = post.content[locale];
          const category = getCategoryBySlug(post.categorySlug);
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
                  {category ? `${category.name[locale]} · ` : ''}
                  {post.readingTimeMinutes} {t.common.minutesRead}
                </p>
                <h2 className="mt-1 line-clamp-2 text-[13.5px] font-semibold leading-snug text-slate-900 group-hover:text-blue-700 md:mt-2 md:text-[15px] dark:text-white dark:group-hover:text-blue-300 transition-colors">
                  {localized.title}
                </h2>
                <p className="mt-1.5 hidden line-clamp-2 flex-1 text-[13px] text-slate-600 md:block dark:text-slate-400">
                  {localized.excerpt}
                </p>
                <p className="mt-2 hidden text-xs font-medium text-blue-600 md:block dark:text-blue-400">
                  {t.common.readArticle}
                </p>
              </div>
            </AppLink>
          );
        })}
      </div>
    </div>
  );
}

export function BlogDetailPage({ slug }: { slug: string }) {
  const { locale, t, localePath, navigate } = useApp();
  const post = getBlogPostBySlug(slug);

  if (!post) {
    return (
      <div className="tn-page py-12">
        <EmptyState
          title={locale === 'vi' ? 'Không tìm thấy bài viết' : 'Article not found'}
          body={
            locale === 'vi'
              ? 'Bài viết này không tồn tại trong danh mục mẫu.'
              : 'This article does not exist in the Phase 1 blog catalog.'
          }
          actionLabel={t.common.backToBlog}
          onAction={() => navigate(localePath('blog'))}
        />
      </div>
    );
  }

  const localized = post.content[locale];
  const category = getCategoryBySlug(post.categorySlug);

  return (
    <article className="tn-page">
      <Breadcrumbs
        items={[
          { label: locale === 'vi' ? 'Trang chủ' : 'Home', href: localePath() },
          { label: t.nav.blog, href: localePath('blog') },
          { label: localized.title },
        ]}
      />

      <div className="max-w-3xl">
        <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
          {category ? `${category.name[locale]} · ` : ''}
          {post.publishedAt} · {post.readingTimeMinutes} {t.common.minutesRead}
        </p>
        <h1 className="mt-2 text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          {localized.title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
          {localized.excerpt}
        </p>

        <div className="mt-5 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-900 dark:text-white">{post.authorName}</span>
          <span aria-hidden="true">·</span>
          <span>{post.authorRole[locale]}</span>
        </div>

        <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
          <img
            src={post.coverImageUrl}
            alt={localized.title}
            referrerPolicy="no-referrer"
            className="aspect-[16/10] w-full object-cover"
          />
        </div>

        <div className="mt-9 space-y-8">
          {localized.sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
                {section.heading}
              </h2>
              {section.paragraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-[15px] leading-[1.75] text-slate-700 dark:text-slate-300"
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>

        <div className="mt-10 border-t border-slate-200 pt-6 dark:border-slate-800">
          <AppLink
            href={localePath('blog')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t.common.backToBlog}
          </AppLink>
        </div>
      </div>
    </article>
  );
}
