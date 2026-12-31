import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { ApiResponse, AuthSessionPayload, AuthUser } from '../types';

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, string[] | string>;
  };
}

interface AuthContextValue {
  user: AuthUser | null;
  authenticated: boolean;
  loading: boolean;
  databaseConfigured: boolean;
  emailConfigured: boolean;
  csrfToken: string | null;
  refreshSession: () => Promise<AuthSessionPayload | null>;
  ensureCsrfToken: () => Promise<string | null>;
  applyAuthenticatedUser: (user: AuthUser, nextCsrfToken?: string | null) => void;
  clearLocalSession: () => void;
  logout: () => Promise<ApiResult<{ loggedOut: boolean }>>;
  apiFetch: <T>(path: string, init?: RequestInit) => Promise<ApiResult<T>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [databaseConfigured, setDatabaseConfigured] = useState(false);
  const [emailConfigured, setEmailConfigured] = useState(false);
  // CSRF token is kept strictly in React memory (never persisted in localStorage/sessionStorage).
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const csrfRef = useRef<string | null>(null);

  const setCsrf = useCallback((token: string | null) => {
    csrfRef.current = token;
    setCsrfToken(token);
  }, []);

  const refreshSession = useCallback(async (): Promise<AuthSessionPayload | null> => {
    try {
      const response = await fetch('/api/v1/auth/session', {
        method: 'GET',
        credentials: 'include',
        headers: { Accept: 'application/json' },
      });
      const json = (await response.json()) as ApiResponse<AuthSessionPayload>;
      if (!response.ok || !json.success) {
        return null;
      }
      setDatabaseConfigured(json.data.databaseConfigured);
      setEmailConfigured(json.data.emailConfigured);
      setCsrf(json.data.csrfToken || null);
      setUser(json.data.authenticated ? json.data.user : null);
      return json.data;
    } catch {
      return null;
    } finally {
      setLoading(false);
    }
  }, [setCsrf]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const ensureCsrfToken = useCallback(async (): Promise<string | null> => {
    if (csrfRef.current) {
      return csrfRef.current;
    }
    const payload = await refreshSession();
    return payload?.csrfToken ?? null;
  }, [refreshSession]);

  const apiFetch = useCallback(
    async <T,>(path: string, init: RequestInit = {}): Promise<ApiResult<T>> => {
      const method = (init.method ?? 'GET').toUpperCase();
      const headers = new Headers(init.headers);
      if (!headers.has('Accept')) {
        headers.set('Accept', 'application/json');
      }
      if (init.body && typeof init.body === 'string' && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }

      if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
        const token = await ensureCsrfToken();
        if (token) {
          headers.set('X-CSRF-Token', token);
        }
      }

      try {
        const response = await fetch(path, {
          ...init,
          method,
          headers,
          credentials: 'include',
        });

        let payload: ApiResponse<T> | null = null;
        try {
          payload = (await response.json()) as ApiResponse<T>;
        } catch {
          payload = null;
        }

        if (response.ok && payload && payload.success) {
          return { ok: true, status: response.status, data: payload.data };
        }

        const errorCode =
          payload && !payload.success ? payload.error.code : `HTTP_${response.status}`;
        const errorMessage =
          payload && !payload.success
            ? payload.error.message
            : 'Request could not be completed.';
        const errorDetails = payload && !payload.success ? payload.error.details : undefined;

        if (errorCode === 'DATABASE_NOT_CONFIGURED') {
          setDatabaseConfigured(false);
        }

        return {
          ok: false,
          status: response.status,
          error: { code: errorCode, message: errorMessage, details: errorDetails },
        };
      } catch {
        return {
          ok: false,
          status: 0,
          error: {
            code: 'NETWORK_ERROR',
            message: 'Unable to reach the server.',
          },
        };
      }
    },
    [ensureCsrfToken],
  );

  const applyAuthenticatedUser = useCallback(
    (nextUser: AuthUser, nextCsrfToken?: string | null) => {
      setUser(nextUser);
      setDatabaseConfigured(true);
      if (nextCsrfToken) {
        setCsrf(nextCsrfToken);
      }
    },
    [setCsrf],
  );

  const clearLocalSession = useCallback(() => {
    setUser(null);
  }, []);

  const logout = useCallback(async (): Promise<ApiResult<{ loggedOut: boolean }>> => {
    const result = await apiFetch<{ loggedOut: boolean }>('/api/v1/auth/logout', {
      method: 'POST',
    });
    setUser(null);
    void refreshSession();
    return result;
  }, [apiFetch, refreshSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authenticated: Boolean(user),
      loading,
      databaseConfigured,
      emailConfigured,
      csrfToken,
      refreshSession,
      ensureCsrfToken,
      applyAuthenticatedUser,
      clearLocalSession,
      logout,
      apiFetch,
    }),
    [
      user,
      loading,
      databaseConfigured,
      emailConfigured,
      csrfToken,
      refreshSession,
      ensureCsrfToken,
      applyAuthenticatedUser,
      clearLocalSession,
      logout,
      apiFetch,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
