import { useApp } from '../../hooks/useAppContext';
import { ToolNovaLogo } from '../ui/Logo';
import { AppLink } from './AppLink';

export function Footer() {
  const { t, localePath, locale, setLocale } = useApp();

  return (
    <footer className="border-t border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-[#080D19]">
      <div className="tn-safe-footer mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:pt-10">
        <div className="grid grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-3 lg:grid-cols-5 lg:gap-8">
          <div className="col-span-2 sm:col-span-3 lg:col-span-2 space-y-3">
            <AppLink href={localePath()} aria-label="ToolNova Home">
              <ToolNovaLogo />
            </AppLink>
            <p className="max-w-xs text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
              {t.footer.description}
            </p>
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={() => setLocale('vi')}
                className={
                  locale === 'vi'
                    ? 'font-semibold text-blue-600 dark:text-blue-400 cursor-pointer'
                    : 'hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer'
                }
              >
                Tiếng Việt
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={
                  locale === 'en'
                    ? 'font-semibold text-blue-600 dark:text-blue-400 cursor-pointer'
                    : 'hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer'
                }
              >
                English
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.footer.productHeading}
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <AppLink href={localePath('tools')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  {t.nav.tools}
                </AppLink>
              </li>
              <li>
                <AppLink href={localePath('categories/image-tools')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  {locale === 'vi' ? 'Công cụ hình ảnh' : 'Image Tools'}
                </AppLink>
              </li>
              <li>
                <AppLink href={localePath('categories/pdf-tools')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  {locale === 'vi' ? 'Công cụ PDF' : 'PDF Tools'}
                </AppLink>
              </li>
              <li>
                <AppLink href={localePath('pricing')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  {t.nav.pricing}
                </AppLink>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.footer.companyHeading}
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <AppLink href={localePath('blog')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  {t.nav.blog}
                </AppLink>
              </li>
              <li>
                <AppLink href={localePath('about')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  {t.nav.about}
                </AppLink>
              </li>
              <li>
                <AppLink href={localePath('contact')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  {t.nav.contact}
                </AppLink>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.footer.legalHeading}
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <AppLink href={localePath('privacy')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  {t.content.privacyTitle}
                </AppLink>
              </li>
              <li>
                <AppLink href={localePath('terms')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  {t.content.termsTitle}
                </AppLink>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-7 flex flex-col gap-1.5 border-t border-slate-200 pt-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:text-slate-400">
          <p>{t.footer.copyright}</p>
          <p>{t.footer.phaseNote}</p>
        </div>
      </div>
    </footer>
  );
}
