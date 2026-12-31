import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DICT, type TranslationDict } from '../lib/i18n';
import {
  buildLocalePath,
  extractLocaleAndPath,
  matchRoute,
  switchLocaleInUrl,
  type MatchedRoute,
} from '../lib/routes';
import type { Locale, ResolvedTheme, ThemeMode } from '../types';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

interface AppContextValue {
  pathname: string;
  search: string;
  route: MatchedRoute;
  locale: Locale;
  t: TranslationDict;
  themeMode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  toasts: ToastItem[];
  navigate: (to: string, options?: { replace?: boolean }) => void;
  localePath: (subPath?: string) => string;
  setLocale: (target: Locale) => void;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const THEME_STORAGE_KEY = 'toolnova-theme';

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') {
    return 'light';
  }
  try {
    const val = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (val === 'light' || val === 'dark' || val === 'system') {
      return val;
    }
  } catch {
    // ignore storage access issues
  }
  return 'system';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [locationState, setLocationState] = useState<{ pathname: string; search: string }>(() => {
    if (typeof window === 'undefined') {
      return { pathname: '/vi', search: '' };
    }
    return { pathname: window.location.pathname, search: window.location.search };
  });

  const [themeMode, setThemeModeState] = useState<ThemeMode>(readStoredTheme);
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const resolvedTheme: ResolvedTheme = themeMode === 'system' ? systemTheme : themeMode;

  // Normalize bare "/" to "/vi" cleanly without flashing a 404
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const { hasPrefix, subPath } = extractLocaleAndPath(window.location.pathname);
    if (!hasPrefix && subPath === '') {
      const target = '/vi';
      window.history.replaceState({}, '', target + window.location.search);
      setLocationState({ pathname: target, search: window.location.search });
    }
  }, []);

  // Listen to browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      setLocationState({ pathname: window.location.pathname, search: window.location.search });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Listen to OS theme preference when mode === 'system'
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? 'dark' : 'light');
    };
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, []);

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedTheme]);

  const route = useMemo(
    () => matchRoute(locationState.pathname, locationState.search),
    [locationState.pathname, locationState.search],
  );

  const locale = route.locale;
  const t = DICT[locale];

  // Keep <html lang> and font attribute synced with active locale
  useEffect(() => {
    document.documentElement.setAttribute('lang', locale);
    document.documentElement.setAttribute('data-locale', locale);
  }, [locale]);

  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    if (typeof window === 'undefined') {
      return;
    }
    const url = new URL(to, window.location.origin);
    if (options?.replace) {
      window.history.replaceState({}, '', url.pathname + url.search);
    } else {
      window.history.pushState({}, '', url.pathname + url.search);
    }
    setLocationState({ pathname: url.pathname, search: url.search });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const localePath = useCallback(
    (subPath = '') => buildLocalePath(locale, subPath),
    [locale],
  );

  const setLocale = useCallback(
    (target: Locale) => {
      const nextUrl = switchLocaleInUrl(locationState.pathname, locationState.search, target);
      navigate(nextUrl, { replace: false });
    },
    [locationState.pathname, locationState.search, navigate],
  );

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeMode(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setThemeMode]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4200);
    },
    [],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      pathname: locationState.pathname,
      search: locationState.search,
      route,
      locale,
      t,
      themeMode,
      resolvedTheme,
      toasts,
      navigate,
      localePath,
      setLocale,
      setThemeMode,
      toggleTheme,
      pushToast,
      dismissToast,
    }),
    [
      locationState.pathname,
      locationState.search,
      route,
      locale,
      t,
      themeMode,
      resolvedTheme,
      toasts,
      navigate,
      localePath,
      setLocale,
      setThemeMode,
      toggleTheme,
      pushToast,
      dismissToast,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
