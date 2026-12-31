import { lazy, Suspense, useEffect } from 'react';
import { getBlogPostBySlug, getCategoryBySlug, getToolBySlug } from '../data/demoCatalog';
import { useApp } from '../hooks/useAppContext';
import { applySeoMetadata } from '../lib/seo';
import { RouteFallback } from '../components/ui/RouteFallback';
import { HomePage } from '../features/home/HomePage';

const ToolsDirectoryPage = lazy(() =>
  import('../features/tools/ToolsDirectoryPage').then((m) => ({ default: m.ToolsDirectoryPage })),
);
const CategoryDetailPage = lazy(() =>
  import('../features/tools/CategoryDetailPage').then((m) => ({ default: m.CategoryDetailPage })),
);
const ToolDetailPage = lazy(() =>
  import('../features/tools/ToolDetailPage').then((m) => ({ default: m.ToolDetailPage })),
);
const SearchResultsPage = lazy(() =>
  import('../features/tools/SearchResultsPage').then((m) => ({ default: m.SearchResultsPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('../features/account/AuthPages').then((m) => ({ default: m.ForgotPasswordPage })),
);
const LoginPage = lazy(() =>
  import('../features/account/AuthPages').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('../features/account/AuthPages').then((m) => ({ default: m.RegisterPage })),
);
const ResetPasswordPage = lazy(() =>
  import('../features/account/AuthPages').then((m) => ({ default: m.ResetPasswordPage })),
);
const VerifyEmailPage = lazy(() =>
  import('../features/account/AuthPages').then((m) => ({ default: m.VerifyEmailPage })),
);
const DashboardPage = lazy(() =>
  import('../features/account/AccountPages').then((m) => ({ default: m.DashboardPage })),
);
const ProfilePage = lazy(() =>
  import('../features/account/AccountPages').then((m) => ({ default: m.ProfilePage })),
);
const SettingsPage = lazy(() =>
  import('../features/account/AccountPages').then((m) => ({ default: m.SettingsPage })),
);
const SubscriptionPage = lazy(() =>
  import('../features/account/AccountPages').then((m) => ({ default: m.SubscriptionPage })),
);
const BlogListPage = lazy(() =>
  import('../features/content/BlogPages').then((m) => ({ default: m.BlogListPage })),
);
const BlogDetailPage = lazy(() =>
  import('../features/content/BlogPages').then((m) => ({ default: m.BlogDetailPage })),
);
const AboutPage = lazy(() =>
  import('../features/content/StaticPages').then((m) => ({ default: m.AboutPage })),
);
const ContactPage = lazy(() =>
  import('../features/content/StaticPages').then((m) => ({ default: m.ContactPage })),
);
const LegalPage = lazy(() =>
  import('../features/content/StaticPages').then((m) => ({ default: m.LegalPage })),
);
const NotFoundPage = lazy(() =>
  import('../features/content/StaticPages').then((m) => ({ default: m.NotFoundPage })),
);
const PricingPage = lazy(() =>
  import('../features/content/StaticPages').then((m) => ({ default: m.PricingPage })),
);
const AdminPage = lazy(() =>
  import('../features/admin/AdminPage').then((m) => ({ default: m.AdminPage })),
);

export function AppRouter() {
  const { route, locale, pathname, t } = useApp();

  useEffect(() => {
    let title = t.home.metaTitle;
    let description = t.home.metaDescription;

    switch (route.name) {
      case 'tools':
        title = `${t.tools.directoryTitle} – ToolNova`;
        description = t.tools.directorySubtitle;
        break;
      case 'category': {
        const cat = getCategoryBySlug(route.slug);
        title = cat ? `${cat.name[locale]} – ToolNova` : `${t.tools.categoryNotFoundTitle} – ToolNova`;
        description = cat ? cat.description[locale] : t.tools.categoryNotFoundBody;
        break;
      }
      case 'tool': {
        const tool = getToolBySlug(route.slug);
        title = tool ? tool.translations[locale].metaTitle : `${t.tools.toolNotFoundTitle} – ToolNova`;
        description = tool ? tool.translations[locale].metaDescription : t.tools.toolNotFoundBody;
        break;
      }
      case 'search':
        title = `${t.tools.searchTitle} – ToolNova`;
        description = t.tools.searchSubtitle;
        break;
      case 'pricing':
        title = `${t.content.pricingTitle} – ToolNova`;
        description = t.content.pricingSubtitle;
        break;
      case 'login':
        title = `${t.account.loginTitle} – ToolNova`;
        description = t.account.loginSubtitle;
        break;
      case 'register':
        title = `${t.account.registerTitle} – ToolNova`;
        description = t.account.registerSubtitle;
        break;
      case 'forgot-password':
        title = `${t.account.forgotTitle} – ToolNova`;
        description = t.account.forgotSubtitle;
        break;
      case 'reset-password':
        title = `${t.account.resetTitle} – ToolNova`;
        description = t.account.resetSubtitle;
        break;
      case 'verify-email':
        title = `${t.account.verifyTitle} – ToolNova`;
        description = t.account.verifySubtitle;
        break;
      case 'dashboard':
        title = `${t.account.dashboardTitle} – ToolNova`;
        description = t.account.dashboardSubtitle;
        break;
      case 'profile':
        title = `${t.account.profileTitle} – ToolNova`;
        description = t.account.profileSubtitle;
        break;
      case 'settings':
        title = `${t.account.settingsTitle} – ToolNova`;
        description = t.account.settingsSubtitle;
        break;
      case 'subscription':
        title = `${t.account.subscriptionTitle} – ToolNova`;
        description = t.account.subscriptionSubtitle;
        break;
      case 'blog':
        title = `${t.content.blogTitle} – ToolNova`;
        description = t.content.blogSubtitle;
        break;
      case 'blog-detail': {
        const post = getBlogPostBySlug(route.slug);
        title = post ? post.content[locale].metaTitle : `Blog – ToolNova`;
        description = post ? post.content[locale].metaDescription : t.content.blogSubtitle;
        break;
      }
      case 'about':
        title = `${t.content.aboutTitle} – ToolNova`;
        description = t.content.aboutSubtitle;
        break;
      case 'contact':
        title = `${t.content.contactTitle} – ToolNova`;
        description = t.content.contactSubtitle;
        break;
      case 'privacy':
        title = `${t.content.privacyTitle} – ToolNova`;
        description = t.content.privacySubtitle;
        break;
      case 'terms':
        title = `${t.content.termsTitle} – ToolNova`;
        description = t.content.termsSubtitle;
        break;
      case 'admin':
        title = `${t.admin.title} – ToolNova`;
        description = t.admin.subtitle;
        break;
      case 'not-found':
        title = `404 – ${t.notFound.title} – ToolNova`;
        description = t.notFound.body;
        break;
      default:
        break;
    }

    applySeoMetadata({
      title,
      description,
      locale,
      pathname,
      noIndex:
        route.name === 'admin' ||
        route.name === 'not-found' ||
        route.name === 'reset-password' ||
        route.name === 'verify-email',
    });
  }, [route, locale, pathname, t]);

  if (route.name === 'home') {
    return <HomePage />;
  }

  const renderLazyRoute = () => {
    switch (route.name) {
      case 'tools':
        return <ToolsDirectoryPage />;
      case 'category':
        return <CategoryDetailPage slug={route.slug} />;
      case 'tool':
        return <ToolDetailPage slug={route.slug} />;
      case 'search':
        return <SearchResultsPage initialQuery={route.query} />;
      case 'pricing':
        return <PricingPage />;
      case 'login':
        return <LoginPage />;
      case 'register':
        return <RegisterPage />;
      case 'forgot-password':
        return <ForgotPasswordPage />;
      case 'reset-password':
        return <ResetPasswordPage token={route.token} />;
      case 'verify-email':
        return <VerifyEmailPage token={route.token} />;
      case 'dashboard':
        return <DashboardPage />;
      case 'profile':
        return <ProfilePage />;
      case 'settings':
        return <SettingsPage />;
      case 'subscription':
        return <SubscriptionPage />;
      case 'blog':
        return <BlogListPage />;
      case 'blog-detail':
        return <BlogDetailPage slug={route.slug} />;
      case 'about':
        return <AboutPage />;
      case 'contact':
        return <ContactPage />;
      case 'privacy':
        return <LegalPage kind="privacy" />;
      case 'terms':
        return <LegalPage kind="terms" />;
      case 'admin':
        return <AdminPage section={route.section} />;
      case 'not-found':
        return <NotFoundPage />;
    }
  };

  return (
    <Suspense fallback={<RouteFallback label={locale === 'vi' ? 'Đang tải...' : 'Loading...'} />}>
      {renderLazyRoute()}
    </Suspense>
  );
}
