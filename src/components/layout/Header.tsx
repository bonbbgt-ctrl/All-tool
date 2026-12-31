import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, Menu, Moon, Search, Sun, User, X } from 'lucide-react';
import { useApp } from '../../hooks/useAppContext';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../lib/cn';
import { ToolNovaLogo } from '../ui/Logo';
import { Button, buttonClassName } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { AppLink } from './AppLink';

export function Header() {
  const { locale, setLocale, resolvedTheme, toggleTheme, t, localePath, route, pathname, navigate, pushToast } =
    useApp();
  const { authenticated, user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');

  // Close mobile menu automatically when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Close mobile menu on Escape key
  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const navItems = [
    { label: t.nav.tools, href: localePath('tools'), active: route.name === 'tools' || route.name === 'tool' },
    { label: t.nav.categories, href: localePath('tools'), active: route.name === 'category', hash: 'categories' },
    { label: t.nav.pricing, href: localePath('pricing'), active: route.name === 'pricing' },
    { label: t.nav.blog, href: localePath('blog'), active: route.name === 'blog' || route.name === 'blog-detail' },
  ];

  const handleQuickSearch = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = quickQuery.trim();
    setSearchModalOpen(false);
    setMobileMenuOpen(false);
    navigate(trimmed ? `${localePath('search')}?q=${encodeURIComponent(trimmed)}` : localePath('tools'));
  };

  const handleCategoryNav = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    setMobileMenuOpen(false);
    if (route.name === 'home') {
      const target = document.getElementById('categories');
      target?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate(localePath('tools'));
    }
  };

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await logout();
    pushToast({
      title: locale === 'vi' ? 'Đã đăng xuất' : 'Signed out',
      tone: 'info',
    });
    if (
      route.name === 'dashboard' ||
      route.name === 'profile' ||
      route.name === 'settings' ||
      route.name === 'subscription'
    ) {
      navigate(localePath('login'));
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 h-16 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-[#0B1120]/95">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:gap-8">
          <AppLink
            href={localePath()}
            aria-label="ToolNova Home"
            className="focus-visible:rounded-md"
          >
            <ToolNovaLogo />
          </AppLink>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => (
              <AppLink
                key={item.label}
                href={item.href}
                onClick={item.hash ? handleCategoryNav : undefined}
                aria-current={item.active ? 'page' : undefined}
                className={cn(
                  'whitespace-nowrap shrink-0 py-1 transition-colors duration-150',
                  item.active
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white',
                )}
              >
                {item.label}
              </AppLink>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              aria-label={t.common.searchAction}
              className="inline-flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            <div
              role="group"
              aria-label={t.common.switchLanguage}
              className="hidden sm:inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-900"
            >
              <button
                type="button"
                onClick={() => setLocale('vi')}
                aria-pressed={locale === 'vi'}
                className={cn(
                  'h-7 rounded-md px-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer',
                  locale === 'vi'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
                )}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => setLocale('en')}
                aria-pressed={locale === 'en'}
                className={cn(
                  'h-7 rounded-md px-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer',
                  locale === 'en'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
                )}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={t.theme.toggleLabel}
              className="inline-flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <div className="hidden sm:flex items-center gap-1.5 ml-1">
              {authenticated && user ? (
                <>
                  <AppLink
                    href={localePath('dashboard')}
                    className={buttonClassName({ variant: 'secondary', size: 'sm' })}
                  >
                    <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="max-w-[9rem] truncate">{user.fullName}</span>
                  </AppLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label={t.account.logoutAction}
                    title={t.account.logoutAction}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <AppLink
                  href={localePath('login')}
                  className={buttonClassName({ variant: 'primary', size: 'sm' })}
                >
                  {t.nav.signIn}
                </AppLink>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? t.common.closeMenu : t.common.openMenu}
              className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 active:bg-slate-200/70 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

      </header>

      {/* Mobile navigation drawer with backdrop (outside header so backdrop-blur doesn't clip fixed overlay) */}
      {mobileMenuOpen ? (
        <>
          <button
            type="button"
            aria-label={t.common.closeMenu}
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden fixed inset-0 top-16 z-40 bg-slate-950/40 backdrop-blur-[1px] cursor-default"
          />
          <div className="md:hidden tn-enter tn-safe-drawer fixed inset-x-0 top-16 z-50 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-slate-200 bg-white px-4 pt-3 shadow-lg dark:border-slate-800 dark:bg-[#0B1120]">
            <nav aria-label="Mobile" className="flex flex-col space-y-1">
              {navItems.map((item) => (
                <AppLink
                  key={item.label}
                  href={item.href}
                  aria-current={item.active ? 'page' : undefined}
                  onClick={(event) => {
                    if (item.hash) {
                      handleCategoryNav(event);
                    } else {
                      setMobileMenuOpen(false);
                    }
                  }}
                  className={cn(
                    'flex h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors',
                    item.active
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800',
                  )}
                >
                  {item.label}
                </AppLink>
              ))}
              <div className="my-1.5 border-t border-slate-100 dark:border-slate-800" />
              <AppLink
                href={localePath('dashboard')}
                aria-current={route.name === 'dashboard' ? 'page' : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  'flex h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors',
                  route.name === 'dashboard'
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800',
                )}
              >
                {t.nav.dashboard}
              </AppLink>
            </nav>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div
                role="group"
                aria-label={t.common.switchLanguage}
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-900"
              >
                <button
                  type="button"
                  onClick={() => setLocale('vi')}
                  aria-pressed={locale === 'vi'}
                  className={cn(
                    'h-8 rounded-md px-3 text-xs font-medium cursor-pointer transition-colors',
                    locale === 'vi'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                      : 'text-slate-500 dark:text-slate-400',
                  )}
                >
                  Tiếng Việt
                </button>
                <button
                  type="button"
                  onClick={() => setLocale('en')}
                  aria-pressed={locale === 'en'}
                  className={cn(
                    'h-8 rounded-md px-3 text-xs font-medium cursor-pointer transition-colors',
                    locale === 'en'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                      : 'text-slate-500 dark:text-slate-400',
                  )}
                >
                  English
                </button>
              </div>
              {authenticated ? (
                <Button variant="secondary" size="sm" onClick={handleLogout}>
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.account.logoutAction}</span>
                </Button>
              ) : (
                <AppLink
                  href={localePath('login')}
                  onClick={() => setMobileMenuOpen(false)}
                  className={buttonClassName({ variant: 'primary', size: 'sm' })}
                >
                  {t.nav.signIn}
                </AppLink>
              )}
            </div>
          </div>
        </>
      ) : null}

      <Modal
        open={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        title={t.common.searchAction}
        closeLabel={t.common.close}
      >
        <form onSubmit={handleQuickSearch} className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              autoFocus
              value={quickQuery}
              onChange={(event) => setQuickQuery(event.target.value)}
              placeholder={t.common.searchPlaceholderShort}
              aria-label={t.common.searchPlaceholder}
              className="tn-input h-10 pl-9 pr-9"
            />
            {quickQuery ? (
              <button
                type="button"
                onClick={() => setQuickQuery('')}
                aria-label={t.common.clearFilters}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <Button type="submit">{t.common.searchAction}</Button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
          {['PDF', 'JSON', 'QR', 'WebP'].map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                setQuickQuery(term);
                setSearchModalOpen(false);
                navigate(`${localePath('search')}?q=${encodeURIComponent(term)}`);
              }}
              className="rounded-md border border-slate-200 px-2.5 py-1 text-slate-600 hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-blue-500/50 dark:hover:text-blue-300 cursor-pointer transition-colors"
            >
              {term}
            </button>
          ))}
        </div>
      </Modal>
    </>
  );
}
